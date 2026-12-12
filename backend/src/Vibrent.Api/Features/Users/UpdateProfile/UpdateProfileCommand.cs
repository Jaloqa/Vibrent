using MediatR;
using Vibrent.Domain.Common;

namespace Vibrent.Api.Features.Users.UpdateProfile;

public sealed record UpdateProfileCommand(
    Guid UserId,
    string DisplayName,
    string? Bio,
    string? City,
    DateOnly? BirthDate = null,
    bool? ShowAge = null,
    IReadOnlyCollection<string>? Styles = null,
    IReadOnlyCollection<string>? Interests = null,
    IReadOnlyCollection<string>? Hobbies = null,
    IReadOnlyCollection<Guid>? FavoriteCategoryIds = null,
    bool? EmailNotifications = null)
    : IRequest<Result<ProfileResponse>>, ICommand;
