using Shouldly;
using Vibrent.Domain.Ratings;
using static Vibrent.Api.UnitTests.Domain.DomainFactory;

namespace Vibrent.Api.UnitTests.Domain;

public sealed class RatingTests
{
    [Fact]
    public void Should_CreateRating_When_AttendeesRateEachOtherAfterEvent()
    {
        var @event = CreateEvent();
        var participant = Guid.CreateVersion7();
        var after = @event.StartsAt.AddHours(2);

        var rating = Rating.Create(@event, new HashSet<Guid> { @event.OrganizerId, participant }, participant, @event.OrganizerId, 5, null, after);

        rating.IsSuccess.ShouldBeTrue();
        rating.Value.Score.ShouldBe(5);
    }

    [Fact]
    public void Should_ReturnEventNotFinished_When_EventIsUpcoming()
    {
        var @event = CreateEvent();
        var participant = Guid.CreateVersion7();

        Rating.Create(@event, new HashSet<Guid> { @event.OrganizerId, participant }, participant, @event.OrganizerId, 5, null, @event.StartsAt.AddMinutes(-1))
            .Error.ShouldBe(RatingErrors.EventNotFinished);
    }

    [Fact]
    public void Should_ReturnWindowClosed_When_TooLateAfterEvent()
    {
        var @event = CreateEvent();
        var participant = Guid.CreateVersion7();

        Rating.Create(@event, new HashSet<Guid> { @event.OrganizerId, participant }, participant, @event.OrganizerId, 5, null, @event.StartsAt.AddDays(Rating.WindowDays).AddMinutes(1))
            .Error.ShouldBe(RatingErrors.WindowClosed);
    }

    [Fact]
    public void Should_ReturnEventCancelled_When_EventWasCancelled()
    {
        var @event = CreateEvent();
        @event.Cancel();

        Rating.CanRate(@event, @event.StartsAt.AddHours(1)).Error.ShouldBe(RatingErrors.EventCancelled);
    }

    [Fact]
    public void Should_ReturnNotAttendee_When_RatedUserDidNotAttend()
    {
        var @event = CreateEvent();
        var participant = Guid.CreateVersion7();

        Rating.Create(@event, new HashSet<Guid> { @event.OrganizerId, participant }, participant, Guid.CreateVersion7(), 4, null, @event.StartsAt.AddHours(1))
            .Error.ShouldBe(RatingErrors.NotAttendee);
    }
}
