namespace Vibrent.Api.Features.Ratings.ListEventRatees;

public sealed record EventRateesResponse(
    bool CanRate,
    string? BlockedReason,
    DateTimeOffset ClosesAt,
    IReadOnlyList<RateeResponse> Attendees);

public sealed record RateeResponse(
    Guid UserId,
    string DisplayName,
    string? AvatarUrl,
    bool IsOrganizer,
    int? MyScore,
    string? MyComment);
