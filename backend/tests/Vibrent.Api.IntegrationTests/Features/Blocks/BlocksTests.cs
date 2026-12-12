using System.Net;
using System.Net.Http.Json;
using Shouldly;
using Vibrent.Api.Common.Pagination;
using Vibrent.Api.Features.Applications.ListMyApplications;
using Vibrent.Api.Features.Blocks.ListBlocks;
using Vibrent.Api.Features.Events;
using Vibrent.Api.IntegrationTests.Features.Applications;
using Vibrent.Api.IntegrationTests.Features.Events;
using Vibrent.Domain.Applications;

namespace Vibrent.Api.IntegrationTests.Features.Blocks;

[Collection(ApiFixtureDefinition.Name)]
public sealed class BlocksTests(ApiFactory factory)
{
    [Fact]
    public async Task Should_ListBlockedUser_When_UserBlocksSomeone()
    {
        using var user = await factory.SignedInClientAsync();
        using var other = await factory.SignedInClientAsync();
        var otherId = await other.GetMyIdAsync();

        using var response = await user.PutAsync(new Uri($"/users/me/blocks/{otherId}", UriKind.Relative), content: null);

        response.StatusCode.ShouldBe(HttpStatusCode.NoContent);
        var blocks = (await user.GetFromJsonAsync<PagedResponse<BlockedUserResponse>>("/users/me/blocks")).ShouldNotBeNull();
        blocks.Items.ShouldHaveSingleItem().UserId.ShouldBe(otherId);
    }

    [Fact]
    public async Task Should_StaySingleBlock_When_UserBlocksTwice()
    {
        using var user = await factory.SignedInClientAsync();
        using var other = await factory.SignedInClientAsync();
        var otherId = await other.GetMyIdAsync();
        (await user.PutAsync(new Uri($"/users/me/blocks/{otherId}", UriKind.Relative), content: null)).EnsureSuccessStatusCode();

        using var response = await user.PutAsync(new Uri($"/users/me/blocks/{otherId}", UriKind.Relative), content: null);

        response.StatusCode.ShouldBe(HttpStatusCode.NoContent);
        (await user.GetFromJsonAsync<PagedResponse<BlockedUserResponse>>("/users/me/blocks")).ShouldNotBeNull().TotalCount.ShouldBe(1);
    }

    [Fact]
    public async Task Should_ReturnValidationProblem_When_UserBlocksThemselves()
    {
        using var user = await factory.SignedInClientAsync();
        var myId = await user.GetMyIdAsync();

        using var response = await user.PutAsync(new Uri($"/users/me/blocks/{myId}", UriKind.Relative), content: null);

        response.StatusCode.ShouldBe(HttpStatusCode.BadRequest);
        (await response.ReadProblemCodeAsync()).ShouldBe("User.CannotBlockSelf");
    }

    [Fact]
    public async Task Should_HideProfilesBothWays_When_UserIsBlocked()
    {
        using var user = await factory.SignedInClientAsync();
        using var other = await factory.SignedInClientAsync();
        var userId = await user.GetMyIdAsync();
        var otherId = await other.GetMyIdAsync();
        (await user.PutAsync(new Uri($"/users/me/blocks/{otherId}", UriKind.Relative), content: null)).EnsureSuccessStatusCode();

        using var mine = await user.GetAsync(new Uri($"/users/{otherId}", UriKind.Relative));
        using var theirs = await other.GetAsync(new Uri($"/users/{userId}", UriKind.Relative));

        mine.StatusCode.ShouldBe(HttpStatusCode.NotFound);
        theirs.StatusCode.ShouldBe(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Should_HideOrganizerEventsAndRejectSwipe_When_OrganizerBlockedUser()
    {
        using var organizer = await factory.SignedInClientAsync();
        var @event = await organizer.CreateEventAsync(EventsTestData.ValidRequest(title: $"Blocked {Guid.NewGuid():N}"));
        using var user = await factory.SignedInClientAsync();
        var userId = await user.GetMyIdAsync();
        (await organizer.PutAsync(new Uri($"/users/me/blocks/{userId}", UriKind.Relative), content: null)).EnsureSuccessStatusCode();

        var feed = await user.GetFeedAsync("/events/feed?limit=50");
        using var swipe = await user.PostAsJsonAsync($"/events/{@event.Id}/swipe", new { decision = "Like" });

        feed.Items.ShouldNotContain(card => card.Id == @event.Id);
        swipe.StatusCode.ShouldBe(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Should_WithdrawSharedApplicationsAndFreeSeat_When_UserIsBlocked()
    {
        using var organizer = await factory.SignedInClientAsync();
        var @event = await organizer.CreateEventAsync(EventsTestData.ValidRequest(capacity: 2));
        using var participant = await factory.SignedInClientAsync();
        var applicationId = await participant.ApplyAsync(@event.Id);
        (await organizer.DecideAsync(applicationId, "Accepted")).EnsureSuccessStatusCode();
        var participantId = await participant.GetMyIdAsync();

        (await organizer.PutAsync(new Uri($"/users/me/blocks/{participantId}", UriKind.Relative), content: null)).EnsureSuccessStatusCode();

        var mine = (await participant.GetFromJsonAsync<PagedResponse<MyApplicationResponse>>("/applications/mine", ApiClientExtensions.JsonOptions)).ShouldNotBeNull();
        mine.Items.Single(application => application.Id == applicationId).Status.ShouldBe(ApplicationStatus.Withdrawn);
        var reloaded = (await organizer.GetFromJsonAsync<EventResponse>($"/events/{@event.Id}", ApiClientExtensions.JsonOptions)).ShouldNotBeNull();
        reloaded.FreeSeats.ShouldBe(2);
    }

    [Fact]
    public async Task Should_ShowProfileAgain_When_BlockIsRemoved()
    {
        using var user = await factory.SignedInClientAsync();
        using var other = await factory.SignedInClientAsync();
        var otherId = await other.GetMyIdAsync();
        (await user.PutAsync(new Uri($"/users/me/blocks/{otherId}", UriKind.Relative), content: null)).EnsureSuccessStatusCode();

        using var removed = await user.DeleteAsync(new Uri($"/users/me/blocks/{otherId}", UriKind.Relative));
        using var profile = await user.GetAsync(new Uri($"/users/{otherId}", UriKind.Relative));

        removed.StatusCode.ShouldBe(HttpStatusCode.NoContent);
        profile.StatusCode.ShouldBe(HttpStatusCode.OK);
    }
}
