using Vibrent.Domain.Common;

namespace Vibrent.Domain.Users;

public sealed class User
{
    private User()
    {
    }

    public Guid Id { get; private set; }

    public string Email { get; private set; } = string.Empty;

    public string PasswordHash { get; private set; } = string.Empty;

    public string DisplayName { get; private set; } = string.Empty;

    public string? Bio { get; private set; }

    public string? AvatarUrl { get; private set; }

    public string? City { get; private set; }

    public DateOnly? BirthDate { get; private set; }

    public bool ShowAge { get; private set; } = true;

    public bool EmailNotifications { get; private set; } = true;

    public List<string> Styles { get; private set; } = [];

    public List<string> Interests { get; private set; } = [];

    public List<string> Hobbies { get; private set; } = [];

    public List<Guid> FavoriteCategoryIds { get; private set; } = [];

    public UserRole Role { get; private set; }

    public bool IsBlocked { get; private set; }

    public DateTimeOffset CreatedAt { get; private set; }

    public static User Register(string email, string displayName, DateTimeOffset now) => new()
    {
        Id = Guid.CreateVersion7(now),
        Email = NormalizeEmail(email),
        DisplayName = displayName,
        Role = UserRole.User,
        CreatedAt = now,
    };

    public static string NormalizeEmail(string email) => email.Trim().ToLowerInvariant();

    public void UpdateProfile(string displayName, string? bio, string? city)
    {
        DisplayName = displayName;
        Bio = bio;
        City = city;
    }

    public void UpdateDetails(ProfileDetails details)
    {
        ArgumentNullException.ThrowIfNull(details);

        BirthDate = details.BirthDate ?? BirthDate;
        ShowAge = details.ShowAge ?? ShowAge;
        Styles = Distinct(details.Styles) ?? Styles;
        Interests = Distinct(details.Interests) ?? Interests;
        Hobbies = Distinct(details.Hobbies) ?? Hobbies;
        FavoriteCategoryIds = details.FavoriteCategoryIds?.Distinct().ToList() ?? FavoriteCategoryIds;
        EmailNotifications = details.EmailNotifications ?? EmailNotifications;
    }

    public int? AgeOn(DateOnly today) => BirthDate is { } birthDate ? AgeBetween(birthDate, today) : null;

    public static int AgeBetween(DateOnly birthDate, DateOnly today)
    {
        var age = today.Year - birthDate.Year;

        return birthDate > today.AddYears(-age) ? age - 1 : age;
    }

    public void ChangeAvatar(string? avatarUrl) => AvatarUrl = avatarUrl;

    public void ChangePasswordHash(string passwordHash) => PasswordHash = passwordHash;

    public void PromoteToAdmin() => Role = UserRole.Admin;

    public Result Block()
    {
        if (Role == UserRole.Admin)
        {
            return UserErrors.CannotBlockAdmin;
        }

        IsBlocked = true;

        return Result.Success();
    }

    public void Unblock() => IsBlocked = false;

    private static List<string>? Distinct(IEnumerable<string>? values) => values?
        .Select(value => value.Trim())
        .Where(value => value.Length > 0)
        .Distinct(StringComparer.OrdinalIgnoreCase)
        .ToList();
}
