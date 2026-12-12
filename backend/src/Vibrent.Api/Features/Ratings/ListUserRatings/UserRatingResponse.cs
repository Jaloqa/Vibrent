namespace Vibrent.Api.Features.Ratings.ListUserRatings;

public sealed record UserRatingResponse(
    Guid Id,
    int Score,
    string? Comment,
    DateTimeOffset CreatedAt,
    Guid RaterId,
    string RaterName,
    string? RaterAvatarUrl,
    Guid EventId,
    string EventTitle);
