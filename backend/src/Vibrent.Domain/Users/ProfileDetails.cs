namespace Vibrent.Domain.Users;

public sealed record ProfileDetails(
    DateOnly? BirthDate,
    bool? ShowAge,
    IReadOnlyCollection<string>? Styles,
    IReadOnlyCollection<string>? Interests,
    IReadOnlyCollection<string>? Hobbies,
    IReadOnlyCollection<Guid>? FavoriteCategoryIds,
    bool? EmailNotifications = null);
