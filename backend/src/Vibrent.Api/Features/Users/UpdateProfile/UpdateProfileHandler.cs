using MediatR;
using Microsoft.EntityFrameworkCore;
using Vibrent.Domain.Categories;
using Vibrent.Domain.Common;
using Vibrent.Domain.Users;
using Vibrent.Infrastructure.Persistence;

namespace Vibrent.Api.Features.Users.UpdateProfile;

internal sealed class UpdateProfileHandler(AppDbContext dbContext)
    : IRequestHandler<UpdateProfileCommand, Result<ProfileResponse>>
{
    public async Task<Result<ProfileResponse>> Handle(UpdateProfileCommand command, CancellationToken cancellationToken)
    {
        var user = await dbContext.Users.SingleOrDefaultAsync(candidate => candidate.Id == command.UserId, cancellationToken);
        if (user is null)
        {
            return UserErrors.NotFound;
        }

        if (command.FavoriteCategoryIds is { Count: > 0 } categoryIds)
        {
            var distinctIds = categoryIds.Distinct().ToList();
            var known = await dbContext.Categories.CountAsync(category => distinctIds.Contains(category.Id), cancellationToken);
            if (known != distinctIds.Count)
            {
                return CategoryErrors.NotFound;
            }
        }

        user.UpdateProfile(command.DisplayName.Trim(), Normalize(command.Bio), Normalize(command.City));
        user.UpdateDetails(new ProfileDetails(
            command.BirthDate,
            command.ShowAge,
            command.Styles,
            command.Interests,
            command.Hobbies,
            command.FavoriteCategoryIds,
            command.EmailNotifications));
        await dbContext.SaveChangesAsync(cancellationToken);

        return ProfileResponse.From(user);
    }

    private static string? Normalize(string? value) => string.IsNullOrWhiteSpace(value) ? null : value.Trim();
}
