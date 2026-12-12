namespace Vibrent.Api.Features.Users.GetUserProfile;

public sealed record UserProfileResponse(
    Guid Id,
    string DisplayName,
    string? Bio,
    string? AvatarUrl,
    string? City,
    int? Age,
    IReadOnlyList<string> Styles,
    IReadOnlyList<string> Interests,
    IReadOnlyList<string> Hobbies,
    IReadOnlyList<Guid> FavoriteCategoryIds,
    DateTimeOffset MemberSince,
    double? RatingAverage,
    int RatingCount);
