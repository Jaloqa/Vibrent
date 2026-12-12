namespace Vibrent.Api.Features.Ratings.RateAttendee;

public sealed record RatingResponse(Guid Id, Guid EventId, Guid RatedUserId, int Score, string? Comment, DateTimeOffset CreatedAt);
