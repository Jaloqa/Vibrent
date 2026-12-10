using System.Net;
using System.Net.Http.Json;
using Shouldly;
using Vibrent.Api.Common;
using Vibrent.Api.Common.Pagination;
using Vibrent.Api.Features.Applications.DecideApplication;
using Vibrent.Api.Features.Applications.ListEventApplications;
using Vibrent.Api.Features.Applications.ListMyApplications;
using Vibrent.Api.Features.Events.ListMyEvents;
using Vibrent.Api.IntegrationTests.Features.Applications;
using Vibrent.Api.IntegrationTests.Features.Events;
using Vibrent.Domain.Applications;

namespace Vibrent.Api.IntegrationTests.Features.Flows;

[Collection(ApiFixtureDefinition.Name)]
public sealed class MainFlowTests(ApiFactory factory)
{
    [Fact]
    public async Task Should_CompleteMainFlow_When_OrganizerAcceptsAndParticipantWithdraws()
    {
        using var organizer = await factory.SignedInClientAsync();
        var created = await organizer.CreateEventAsync(EventsTestData.ValidRequest(capacity: 1, title: $"Flow {Guid.NewGuid():N}"));
        using var anna = await factory.SignedInClientAsync();
        using var bartek = await factory.SignedInClientAsync();
        var annaId = await anna.GetMyIdAsync();

        (await FeedContainsAsync(anna, created.Id)).ShouldBeTrue();
        var annaApplication = await anna.ApplyAsync(created.Id);

        using (var pending = await organizer.GetAsync($"/events/{created.Id}/applications?status=Pending"))
        {
            var applicant = (await pending.ReadAsAsync<PagedResponse<EventApplicationResponse>>()).Items.ShouldHaveSingleItem();
            applicant.Applicant.Id.ShouldBe(annaId);
        }

        using (var accept = await organizer.DecideAsync(annaApplication, "Accepted"))
        {
            accept.StatusCode.ShouldBe(HttpStatusCode.OK);
            (await accept.ReadAsAsync<ApplicationDecisionResponse>()).EventFreeSeats.ShouldBe(0);
        }

        (await FeedContainsAsync(bartek, created.Id)).ShouldBeFalse();
        using (var mine = await anna.GetAsync("/applications/mine"))
        {
            var application = (await mine.ReadAsAsync<PagedResponse<MyApplicationResponse>>()).Items.ShouldHaveSingleItem();
            application.Status.ShouldBe(ApplicationStatus.Accepted);
            application.EventStatus.ShouldBe(EventState.Active);
        }

        using (var withdraw = await anna.WithdrawAsync(annaApplication))
        {
            withdraw.StatusCode.ShouldBe(HttpStatusCode.NoContent);
        }

        (await FeedContainsAsync(bartek, created.Id)).ShouldBeTrue();
        var bartekApplication = await bartek.ApplyAsync(created.Id);
        (await organizer.DecideAsync(bartekApplication, "Accepted")).StatusCode.ShouldBe(HttpStatusCode.OK);

        using var myEvents = await organizer.GetAsync("/events/mine?pageSize=100");
        var summary = (await myEvents.ReadAsAsync<PagedResponse<MyEventResponse>>()).Items.Single(@event => @event.Id == created.Id);
        summary.AcceptedCount.ShouldBe(1);
        summary.FreeSeats.ShouldBe(0);
        summary.PendingApplications.ShouldBe(0);
    }

    [Fact]
    public async Task Should_ReturnAlreadySwiped_When_UserReappliesAfterWithdrawing()
    {
        using var organizer = await factory.SignedInClientAsync();
        var created = await organizer.CreateEventAsync();
        using var participant = await factory.SignedInClientAsync();
        var applicationId = await participant.ApplyAsync(created.Id);
        (await participant.WithdrawAsync(applicationId)).EnsureSuccessStatusCode();

        using var again = await participant.PostAsJsonAsync($"/events/{created.Id}/swipe", new { decision = "Like" });

        again.StatusCode.ShouldBe(HttpStatusCode.Conflict);
        (await again.ReadProblemCodeAsync()).ShouldBe("Swipe.AlreadySwiped");
    }

    private static async Task<bool> FeedContainsAsync(HttpClient client, Guid eventId)
    {
        string? cursor = null;
        do
        {
            var page = await client.GetFeedAsync(cursor is null ? "/events/feed?limit=50" : $"/events/feed?limit=50&cursor={cursor}");
            if (page.Items.Any(card => card.Id == eventId))
            {
                return true;
            }

            cursor = page.NextCursor;
        }
        while (cursor is not null);

        return false;
    }
}
