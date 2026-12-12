using Vibrent.Domain.Users;

namespace Vibrent.Api.Features.Users;

public sealed record ProfileResponse(
    Guid Id,
    string Email,
    string DisplayName,
    string? Bio,
    string? AvatarUrl,
    string? City,
    string Role,
    DateOnly? BirthDate,
    bool ShowAge,
    IReadOnlyList<string> Styles,
    IReadOnlyList<string> Interests,
    IReadOnlyList<string> Hobbies,
    IReadOnlyList<Guid> FavoriteCategoryIds,
    bool EmailNotifications)
{
    public static ProfileResponse From(User user)
    {
        ArgumentNullException.ThrowIfNull(user);

        return new ProfileResponse(
            user.Id,
            user.Email,
            user.DisplayName,
            user.Bio,
            user.AvatarUrl,
            user.City,
            user.Role.ToString(),
            user.BirthDate,
            user.ShowAge,
            user.Styles,
            user.Interests,
            user.Hobbies,
            user.FavoriteCategoryIds,
            user.EmailNotifications);
    }
}
