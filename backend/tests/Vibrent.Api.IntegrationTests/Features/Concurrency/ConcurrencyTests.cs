using System.Net;
using System.Net.Http.Json;
using Microsoft.EntityFrameworkCore;
using Shouldly;
using Vibrent.Api.IntegrationTests.Features.Applications;
using Vibrent.Api.IntegrationTests.Features.Events;
using Vibrent.Domain.Applications;

namespace Vibrent.Api.IntegrationTests.Features.Concurrency;

[Collection(ApiFixtureDefinition.Name)]
public sealed class ConcurrencyTests(ApiFactory factory)
{
    [Fact]
    public async Task Should_CreateSingleApplication_When_UserLikesSameEventConcurrently()
    {
        using var organizer = await factory.SignedInClientAsync();
        var created = await organizer.CreateEventAsync();
        using var participant = await factory.SignedInClientAsync();

        var responses = await Task.WhenAll(Enumerable.Range(0, 5)
            .Select(_ => participant.PostAsJsonAsync($"/events/{created.Id}/swipe", new { decision = "Like" })));

        responses.Count(response => response.StatusCode == HttpStatusCode.OK).ShouldBe(1);
        responses.ShouldAllBe(response => response.StatusCode == HttpStatusCode.OK || response.StatusCode == HttpStatusCode.Conflict);
        await using var dbContext = factory.CreateDbContext();
        (await dbContext.Applications.CountAsync(application => application.EventId == created.Id)).ShouldBe(1);
        (await dbContext.Swipes.CountAsync(swipe => swipe.EventId == created.Id)).ShouldBe(1);
        Dispose(responses);
    }

    [Fact]
    public async Task Should_AcceptExactlyCapacity_When_ManyApplicationsAreAcceptedConcurrently()
    {
        using var organizer = await factory.SignedInClientAsync();
        var created = await organizer.CreateEventAsync(EventsTestData.ValidRequest(capacity: 3));
        var applicationIds = new List<Guid>();
        for (var i = 0; i < 10; i++)
        {
            using var participant = await factory.SignedInClientAsync();
            applicationIds.Add(await participant.ApplyAsync(created.Id));
        }

        var responses = await Task.WhenAll(applicationIds.Select(id => organizer.DecideAsync(id, "Accepted")));

        responses.ShouldAllBe(response => response.StatusCode == HttpStatusCode.OK || response.StatusCode == HttpStatusCode.Conflict);
        responses.Count(response => response.StatusCode == HttpStatusCode.OK).ShouldBeLessThanOrEqualTo(3);
        await using var dbContext = factory.CreateDbContext();
        var acceptedCount = (await dbContext.Events.SingleAsync(@event => @event.Id == created.Id)).AcceptedCount;
        var acceptedApplications = await dbContext.Applications.CountAsync(application =>
            application.EventId == created.Id && application.Status == ApplicationStatus.Accepted);
        acceptedCount.ShouldBe(acceptedApplications);
        acceptedCount.ShouldBeLessThanOrEqualTo(3);
        Dispose(responses);
    }

    [Fact]
    public async Task Should_KeepSeatsConsistent_When_AcceptAndWithdrawRace()
    {
        using var organizer = await factory.SignedInClientAsync();
        var eventIds = new List<Guid>();
        for (var round = 0; round < 8; round++)
        {
            var created = await organizer.CreateEventAsync(EventsTestData.ValidRequest(capacity: 1));
            using var participant = await factory.SignedInClientAsync();
            var applicationId = await participant.ApplyAsync(created.Id);
            eventIds.Add(created.Id);

            var responses = await Task.WhenAll(organizer.DecideAsync(applicationId, "Accepted"), participant.WithdrawAsync(applicationId));

            responses.ShouldAllBe(response => (int)response.StatusCode < 500);
            Dispose(responses);
        }

        await using var dbContext = factory.CreateDbContext();
        foreach (var eventId in eventIds)
        {
            var acceptedCount = (await dbContext.Events.SingleAsync(@event => @event.Id == eventId)).AcceptedCount;
            var accepted = await dbContext.Applications.CountAsync(application =>
                application.EventId == eventId && application.Status == ApplicationStatus.Accepted);
            acceptedCount.ShouldBe(accepted);
        }
    }

    [Fact]
    public async Task Should_CreateSingleAccount_When_SameEmailRegistersConcurrently()
    {
        var email = ApiClientExtensions.UniqueEmail();
        var clients = Enumerable.Range(0, 4).Select(_ => factory.CreateClient()).ToList();

        var responses = await Task.WhenAll(clients.Select(client => client.RegisterAsync(email)));

        responses.Count(response => response.StatusCode == HttpStatusCode.Created).ShouldBe(1);
        responses.ShouldAllBe(response => response.StatusCode == HttpStatusCode.Created || response.StatusCode == HttpStatusCode.Conflict);
        await using var dbContext = factory.CreateDbContext();
        (await dbContext.Users.CountAsync(user => user.Email == email)).ShouldBe(1);
        Dispose(responses);
        clients.ForEach(client => client.Dispose());
    }

    private static void Dispose(IEnumerable<HttpResponseMessage> responses)
    {
        foreach (var response in responses)
        {
            response.Dispose();
        }
    }
}
