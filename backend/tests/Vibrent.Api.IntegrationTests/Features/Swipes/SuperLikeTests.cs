using System.Net;
using System.Net.Http.Json;
using Microsoft.EntityFrameworkCore;
using Shouldly;
using Vibrent.Api.Common.Pagination;
using Vibrent.Api.Features.Applications.ListEventApplications;
using Vibrent.Api.Features.Swipes.GetSuperLikes;
using Vibrent.Api.Features.Swipes.SwipeEvent;
using Vibrent.Api.IntegrationTests.Features.Events;
using Vibrent.Domain.Swipes;
using static Vibrent.Api.IntegrationTests.Features.Events.EventsTestData;

namespace Vibrent.Api.IntegrationTests.Features.Swipes;

[Collection(ApiFixtureDefinition.Name)]
public sealed class SuperLikeTests(ApiFactory factory)
{
    [Fact]
    public async Task Should_CreateSuperLikedApplication_When_UserSuperLikesEvent()
    {
        var eventId = await CreateEventAsync();
        using var participant = await SignedInClientAsync();

        using var response = await participant.PostAsJsonAsync($"/events/{eventId}/swipe", new { decision = "SuperLike" });

        response.StatusCode.ShouldBe(HttpStatusCode.OK);
        var swipe = await response.ReadAsAsync<SwipeResponse>();
        swipe.Decision.ShouldBe(SwipeDecision.SuperLike);
        await using var dbContext = factory.CreateDbContext();
        var application = await dbContext.Applications.SingleAsync(candidate => candidate.Id == swipe.ApplicationId);
        application.IsSuperLike.ShouldBeTrue();
    }

    [Fact]
    public async Task Should_ListSuperLikesFirst_When_OrganizerReviewsApplications()
    {
        using var organizer = await SignedInClientAsync();
        var eventId = (await organizer.CreateEventAsync(ValidRequest())).Id;
        using var liker = await SignedInClientAsync();
        using var superLiker = await SignedInClientAsync();
        (await liker.PostAsJsonAsync($"/events/{eventId}/swipe", new { decision = "Like" })).EnsureSuccessStatusCode();
        (await superLiker.PostAsJsonAsync($"/events/{eventId}/swipe", new { decision = "SuperLike" })).EnsureSuccessStatusCode();

        using var response = await organizer.GetAsync(new Uri($"/events/{eventId}/applications?status=Pending", UriKind.Relative));
        var page = await response.ReadAsAsync<PagedResponse<EventApplicationResponse>>();

        var applications = page.ShouldNotBeNull().Items;
        applications.Count.ShouldBe(2);
        applications[0].IsSuperLike.ShouldBeTrue();
        applications[0].Applicant.Id.ShouldBe(await superLiker.GetMyIdAsync());
        applications[1].IsSuperLike.ShouldBeFalse();
    }

    [Fact]
    public async Task Should_ReturnLimitReached_When_DailySuperLikesAreUsed()
    {
        using var participant = await SignedInClientAsync();
        for (var i = 0; i < SuperLikePool.DailyLimit; i++)
        {
            var eventId = await CreateEventAsync();
            (await participant.PostAsJsonAsync($"/events/{eventId}/swipe", new { decision = "SuperLike" })).EnsureSuccessStatusCode();
        }

        var lastEventId = await CreateEventAsync();
        using var response = await participant.PostAsJsonAsync($"/events/{lastEventId}/swipe", new { decision = "SuperLike" });

        response.StatusCode.ShouldBe(HttpStatusCode.Conflict);
        (await response.ReadProblemCodeAsync()).ShouldBe("Swipe.SuperLikeLimitReached");
        using var poolResponse = await participant.GetAsync(new Uri("/users/me/super-likes", UriKind.Relative));
        var pool = await poolResponse.ReadAsAsync<SuperLikesResponse>();
        pool.ShouldNotBeNull().Remaining.ShouldBe(0);
        pool.NextAvailableAt.ShouldNotBeNull().ShouldBeGreaterThan(DateTimeOffset.UtcNow.AddHours(23));
        (await participant.PostAsJsonAsync($"/events/{lastEventId}/swipe", new { decision = "Like" })).StatusCode.ShouldBe(HttpStatusCode.OK);
    }

    [Fact]
    public async Task Should_ReportFullPool_When_UserHasNotSuperLikedToday()
    {
        using var participant = await SignedInClientAsync();

        using var response = await participant.GetAsync(new Uri("/users/me/super-likes", UriKind.Relative));

        var pool = await response.ReadAsAsync<SuperLikesResponse>();
        pool.ShouldNotBeNull().Remaining.ShouldBe(SuperLikePool.DailyLimit);
        pool.Limit.ShouldBe(SuperLikePool.DailyLimit);
        pool.NextAvailableAt.ShouldBeNull();
    }

    private async Task<Guid> CreateEventAsync()
    {
        using var organizer = await SignedInClientAsync();
        return (await organizer.CreateEventAsync(ValidRequest())).Id;
    }

    private async Task<HttpClient> SignedInClientAsync()
    {
        var client = factory.CreateClient();
        client.Authorize(await client.RegisterAndGetTokenAsync());
        return client;
    }
}
