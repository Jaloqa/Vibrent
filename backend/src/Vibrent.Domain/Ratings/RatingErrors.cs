using Vibrent.Domain.Common;

namespace Vibrent.Domain.Ratings;

public static class RatingErrors
{
    public static readonly Error EventNotFinished =
        Error.Conflict("Rating.EventNotFinished", "Attendees can be rated only after the event has taken place.");

    public static readonly Error EventCancelled =
        Error.Conflict("Rating.EventCancelled", "A cancelled event cannot be rated.");

    public static readonly Error WindowClosed =
        Error.Conflict("Rating.WindowClosed", $"Ratings can be given up to {Rating.WindowDays} days after the event.");

    public static readonly Error NotAttendee =
        Error.Forbidden("Rating.NotAttendee", "Only the organizer and accepted participants can rate each other.");

    public static readonly Error CannotRateSelf =
        Error.Validation("Rating.CannotRateSelf", "You cannot rate yourself.");

    public static readonly Error AlreadyRated =
        Error.Conflict("Rating.AlreadyRated", "You have already rated this person for this event.");
}
