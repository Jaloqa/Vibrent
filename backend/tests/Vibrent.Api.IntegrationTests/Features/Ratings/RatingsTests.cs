using System.Net;
using System.Net.Http.Json;
using Microsoft.EntityFrameworkCore;
using Shouldly;
using Vibrent.Api.Common.Pagination;
using Vibrent.Api.Features.Ratings.ListEventRatees;
using Vibrent.Api.Features.Ratings.ListUserRatings;
using Vibrent.Api.Features.Users.GetUserProfile;
using Vibrent.Api.IntegrationTests.Features.Applications;
using Vibrent.Api.IntegrationTests.Features.Events;

namespace Vibrent.Api.IntegrationTests.Features.Ratings;

[Collection(ApiFixtureDefinition.Name)]
public sealed class RatingsTests(ApiFactory factory)
{
    [Fact]
    public async Task Should_SaveRatingAndUpdateProfile_When_ParticipantRatesOrganizer()
    {
        var party = await PastEventAsync();

        using var response = await party.Participant.PostAsJsonAsync(
            $"/events/{party.EventId}/ratings",
            new { ratedUserId = party.OrganizerId, score = 5, comment = "Świetna organizacja" });

        response.StatusCode.ShouldBe(HttpStatusCode.Created);
        var profile = (await party.Participant.GetFromJsonAsync<UserProfileResponse>($"/users/{party.OrganizerId}")).ShouldNotBeNull();
        profile.RatingCount.ShouldBe(1);
        profile.RatingAverage.ShouldBe(5);
        var reviews = (await party.Participant.GetFromJsonAsync<PagedResponse<UserRatingResponse>>($"/users/{party.OrganizerId}/ratings")).ShouldNotBeNull();
        reviews.Items.ShouldHaveSingleItem().Comment.ShouldBe("Świetna organizacja");
    }

    [Fact]
    public async Task Should_ListAttendeesWithMyRatings_When_EventIsFinished()
    {
        var party = await PastEventAsync();
        (await party.Organizer.PostAsJsonAsync($"/events/{party.EventId}/ratings", new { ratedUserId = party.ParticipantId, score = 4 }))
            .EnsureSuccessStatusCode();

        var ratees = (await party.Organizer.GetFromJsonAsync<EventRateesResponse>($"/events/{party.EventId}/ratings/mine")).ShouldNotBeNull();

        ratees.CanRate.ShouldBeTrue();
        var participant = ratees.Attendees.ShouldHaveSingleItem();
        participant.UserId.ShouldBe(party.ParticipantId);
        participant.IsOrganizer.ShouldBeFalse();
        participant.MyScore.ShouldBe(4);
    }

    [Fact]
    public async Task Should_ReturnConflict_When_PersonIsRatedTwice()
    {
        var party = await PastEventAsync();
        (await party.Participant.PostAsJsonAsync($"/events/{party.EventId}/ratings", new { ratedUserId = party.OrganizerId, score = 3 }))
            .EnsureSuccessStatusCode();

        using var response = await party.Participant.PostAsJsonAsync($"/events/{party.EventId}/ratings", new { ratedUserId = party.OrganizerId, score = 1 });

        response.StatusCode.ShouldBe(HttpStatusCode.Conflict);
        (await response.ReadProblemCodeAsync()).ShouldBe("Rating.AlreadyRated");
    }

    [Fact]
    public async Task Should_ReturnConflict_When_EventHasNotHappenedYet()
    {
        var party = await PastEventAsync(startsAgo: TimeSpan.FromHours(-5));

        using var response = await party.Participant.PostAsJsonAsync($"/events/{party.EventId}/ratings", new { ratedUserId = party.OrganizerId, score = 5 });

        response.StatusCode.ShouldBe(HttpStatusCode.Conflict);
        (await response.ReadProblemCodeAsync()).ShouldBe("Rating.EventNotFinished");
    }

    [Fact]
    public async Task Should_ReturnConflict_When_RatingWindowHasClosed()
    {
        var party = await PastEventAsync(startsAgo: TimeSpan.FromDays(15));

        using var response = await party.Participant.PostAsJsonAsync($"/events/{party.EventId}/ratings", new { ratedUserId = party.OrganizerId, score = 5 });

        (await response.ReadProblemCodeAsync()).ShouldBe("Rating.WindowClosed");
    }

    [Fact]
    public async Task Should_ReturnForbidden_When_RaterDidNotAttend()
    {
        var party = await PastEventAsync();
        using var stranger = await factory.SignedInClientAsync();

        using var response = await stranger.PostAsJsonAsync($"/events/{party.EventId}/ratings", new { ratedUserId = party.OrganizerId, score = 1 });

        response.StatusCode.ShouldBe(HttpStatusCode.Forbidden);
        (await response.ReadProblemCodeAsync()).ShouldBe("Rating.NotAttendee");
    }

    [Fact]
    public async Task Should_ReturnValidationProblem_When_ScoreIsOutOfRange()
    {
        var party = await PastEventAsync();

        using var response = await party.Participant.PostAsJsonAsync($"/events/{party.EventId}/ratings", new { ratedUserId = party.OrganizerId, score = 6 });

        response.StatusCode.ShouldBe(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task Should_ReturnValidationProblem_When_UserRatesThemselves()
    {
        var party = await PastEventAsync();

        using var response = await party.Participant.PostAsJsonAsync($"/events/{party.EventId}/ratings", new { ratedUserId = party.ParticipantId, score = 5 });

        (await response.ReadProblemCodeAsync()).ShouldBe("Rating.CannotRateSelf");
    }

    private async Task<Party> PastEventAsync(TimeSpan? startsAgo = null)
    {
        var organizer = await factory.SignedInClientAsync();
        var participant = await factory.SignedInClientAsync();
        var @event = await organizer.CreateEventAsync();
        var participantId = await participant.GetMyIdAsync();
        await factory.SeedApplicationAsync(@event.Id, participantId, accept: true);
        var startsAt = DateTimeOffset.UtcNow - (startsAgo ?? TimeSpan.FromHours(3));
        await using (var dbContext = factory.CreateDbContext())
        {
            await dbContext.Events
                .Where(candidate => candidate.Id == @event.Id)
                .ExecuteUpdateAsync(setters => setters.SetProperty(candidate => candidate.StartsAt, startsAt));
        }

        return new Party(organizer, participant, @event.Id, await organizer.GetMyIdAsync(), participantId);
    }

    private sealed record Party(HttpClient Organizer, HttpClient Participant, Guid EventId, Guid OrganizerId, Guid ParticipantId);
}
