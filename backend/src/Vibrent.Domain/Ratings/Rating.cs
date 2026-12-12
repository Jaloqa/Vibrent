using Vibrent.Domain.Common;
using Vibrent.Domain.Events;

namespace Vibrent.Domain.Ratings;

public sealed class Rating
{
    public const int WindowDays = 14;
    public const int MinScore = 1;
    public const int MaxScore = 5;

    private Rating()
    {
    }

    public Guid Id { get; private set; }

    public Guid EventId { get; private set; }

    public Guid RaterId { get; private set; }

    public Guid RatedUserId { get; private set; }

    public int Score { get; private set; }

    public string? Comment { get; private set; }

    public DateTimeOffset CreatedAt { get; private set; }

    public static DateTimeOffset ClosesAt(Event forEvent)
    {
        ArgumentNullException.ThrowIfNull(forEvent);

        return forEvent.StartsAt.AddDays(WindowDays);
    }

    public static Result CanRate(Event forEvent, DateTimeOffset now)
    {
        ArgumentNullException.ThrowIfNull(forEvent);

        if (forEvent.Status == EventStatus.Cancelled)
        {
            return RatingErrors.EventCancelled;
        }

        if (!forEvent.IsFinished(now))
        {
            return RatingErrors.EventNotFinished;
        }

        return now > ClosesAt(forEvent) ? RatingErrors.WindowClosed : Result.Success();
    }

    public static Result<Rating> Create(
        Event forEvent,
        IReadOnlySet<Guid> attendeeIds,
        Guid raterId,
        Guid ratedUserId,
        int score,
        string? comment,
        DateTimeOffset now)
    {
        ArgumentNullException.ThrowIfNull(attendeeIds);
        ArgumentOutOfRangeException.ThrowIfLessThan(score, MinScore);
        ArgumentOutOfRangeException.ThrowIfGreaterThan(score, MaxScore);

        if (raterId == ratedUserId)
        {
            return RatingErrors.CannotRateSelf;
        }

        var allowed = CanRate(forEvent, now);
        if (allowed.IsFailure)
        {
            return allowed.Error!;
        }

        if (!attendeeIds.Contains(raterId) || !attendeeIds.Contains(ratedUserId))
        {
            return RatingErrors.NotAttendee;
        }

        return new Rating
        {
            Id = Guid.CreateVersion7(now),
            EventId = forEvent.Id,
            RaterId = raterId,
            RatedUserId = ratedUserId,
            Score = score,
            Comment = comment,
            CreatedAt = now,
        };
    }
}
