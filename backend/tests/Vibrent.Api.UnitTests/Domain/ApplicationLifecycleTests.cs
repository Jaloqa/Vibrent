using Shouldly;
using Vibrent.Domain.Applications;
using Vibrent.Domain.Events;
using Vibrent.Domain.Swipes;
using static Vibrent.Api.UnitTests.Domain.DomainFactory;

namespace Vibrent.Api.UnitTests.Domain;

public sealed class ApplicationLifecycleTests
{
    [Fact]
    public void Should_ReuseFreedSeat_When_AcceptedApplicantWithdraws()
    {
        var @event = CreateEvent(capacity: 1);
        var first = CreatePendingApplication(@event);
        var second = CreatePendingApplication(@event);
        first.Accept(@event, Now).IsSuccess.ShouldBeTrue();
        second.Accept(@event, Now).Error.ShouldBe(EventErrors.NoFreeSeats);

        first.Withdraw(@event).IsSuccess.ShouldBeTrue();
        var result = second.Accept(@event, Now);

        result.IsSuccess.ShouldBeTrue();
        @event.AcceptedCount.ShouldBe(1);
        @event.FreeSeats.ShouldBe(0);
        first.Status.ShouldBe(ApplicationStatus.Withdrawn);
        second.Status.ShouldBe(ApplicationStatus.Accepted);
    }

    [Fact]
    public void Should_ReturnCannotWithdraw_When_WithdrawingTwice()
    {
        var @event = CreateEvent(capacity: 2);
        var application = CreatePendingApplication(@event);
        application.Accept(@event, Now);
        application.Withdraw(@event);

        var result = application.Withdraw(@event);

        result.Error.ShouldBe(ApplicationErrors.CannotWithdraw);
        @event.AcceptedCount.ShouldBe(0);
    }

    [Fact]
    public void Should_ReturnNotPending_When_DecidingWithdrawnApplication()
    {
        var @event = CreateEvent(capacity: 2);
        var application = CreatePendingApplication(@event);
        application.Withdraw(@event);

        application.Accept(@event, Now).Error.ShouldBe(ApplicationErrors.NotPending);
        application.Reject(Now).Error.ShouldBe(ApplicationErrors.NotPending);
        @event.AcceptedCount.ShouldBe(0);
    }

    [Fact]
    public void Should_KeepAcceptedCountWithinCapacity_When_ManyApplicantsAreAccepted()
    {
        var @event = CreateEvent(capacity: 3);
        var applications = Enumerable.Range(0, 10).Select(_ => CreatePendingApplication(@event)).ToList();

        var accepted = applications.Count(application => application.Accept(@event, Now).IsSuccess);

        accepted.ShouldBe(3);
        @event.AcceptedCount.ShouldBe(@event.Capacity);
        @event.FreeSeats.ShouldBe(0);
        applications.Count(application => application.Status == ApplicationStatus.Pending).ShouldBe(7);
    }

    [Fact]
    public void Should_FreeSeat_When_AcceptedApplicantWithdrawsFromCancelledEvent()
    {
        var @event = CreateEvent(capacity: 2);
        var application = CreatePendingApplication(@event);
        application.Accept(@event, Now);
        @event.Cancel();

        var result = application.Withdraw(@event);

        result.IsSuccess.ShouldBeTrue();
        @event.AcceptedCount.ShouldBe(0);
    }

    [Fact]
    public void Should_AcceptApplication_When_EventAlreadyStarted()
    {
        var @event = CreateEvent(capacity: 2, startsAt: Now.AddHours(1));
        var application = CreatePendingApplication(@event);
        var afterStart = Now.AddHours(2);

        var result = application.Accept(@event, afterStart);

        @event.IsFinished(afterStart).ShouldBeTrue();
        result.IsSuccess.ShouldBeTrue();
    }

    [Fact]
    public void Should_IncreaseCapacity_When_EventHasAcceptedParticipants()
    {
        var @event = CreateEvent(capacity: 1);
        CreatePendingApplication(@event).Accept(@event, Now);

        var result = @event.ChangeCapacity(5);

        result.IsSuccess.ShouldBeTrue();
        @event.FreeSeats.ShouldBe(4);
    }

    [Fact]
    public void Should_AllowCapacityEqualToAcceptedCount_When_ReducingCapacity()
    {
        var @event = CreateEvent(capacity: 5);
        CreatePendingApplication(@event).Accept(@event, Now);
        CreatePendingApplication(@event).Accept(@event, Now);

        var result = @event.ChangeCapacity(2);

        result.IsSuccess.ShouldBeTrue();
        @event.FreeSeats.ShouldBe(0);
    }

    [Theory]
    [InlineData(0)]
    [InlineData(-1)]
    public void Should_Throw_When_CapacityIsNotPositive(int capacity)
    {
        Should.Throw<ArgumentOutOfRangeException>(() => CreateEvent(capacity: capacity));
        Should.Throw<ArgumentOutOfRangeException>(() => CreateEvent().ChangeCapacity(capacity));
    }

    [Fact]
    public void Should_ReturnNoFreeSeatsOnlyForLike_When_EventIsFull()
    {
        var @event = CreateEvent(capacity: 1);
        CreatePendingApplication(@event).Accept(@event, Now);

        @event.RecordSwipe(Guid.CreateVersion7(), SwipeDecision.Like, Now).Error.ShouldBe(EventErrors.NoFreeSeats);
        @event.RecordSwipe(Guid.CreateVersion7(), SwipeDecision.Dislike, Now).IsSuccess.ShouldBeTrue();
    }

    [Fact]
    public void Should_ReturnOwnEventBeforeOtherChecks_When_OrganizerSwipesCancelledEvent()
    {
        var @event = CreateEvent();
        @event.Cancel();

        @event.RecordSwipe(OrganizerId, SwipeDecision.Like, Now).Error.ShouldBe(EventErrors.OwnEvent);
    }
}
