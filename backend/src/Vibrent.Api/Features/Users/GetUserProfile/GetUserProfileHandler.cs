using MediatR;
using Microsoft.EntityFrameworkCore;
using Vibrent.Api.Common;
using Vibrent.Domain.Common;
using Vibrent.Domain.Users;
using Vibrent.Infrastructure.Persistence;

namespace Vibrent.Api.Features.Users.GetUserProfile;

internal sealed class GetUserProfileHandler(AppDbContext dbContext, TimeProvider timeProvider)
    : IRequestHandler<GetUserProfileQuery, Result<UserProfileResponse>>
{
    public async Task<Result<UserProfileResponse>> Handle(GetUserProfileQuery query, CancellationToken cancellationToken)
    {
        var user = await dbContext.Users
            .AsNoTracking()
            .SingleOrDefaultAsync(candidate => candidate.Id == query.UserId && !candidate.IsBlocked, cancellationToken);
        if (user is null || await dbContext.AreBlocked(query.ViewerId, query.UserId).AnyAsync(cancellationToken))
        {
            return UserErrors.NotFound;
        }

        var ratings = await dbContext.Ratings
            .Where(rating => rating.RatedUserId == user.Id && !dbContext.Users.Any(rater => rater.Id == rating.RaterId && rater.IsBlocked))
            .GroupBy(_ => 1)
            .Select(group => new { Count = group.Count(), Average = group.Average(rating => (double)rating.Score) })
            .SingleOrDefaultAsync(cancellationToken);
        var today = DateOnly.FromDateTime(timeProvider.GetUtcNow().UtcDateTime);

        return new UserProfileResponse(
            user.Id,
            user.DisplayName,
            user.Bio,
            user.AvatarUrl,
            user.City,
            user.ShowAge ? user.AgeOn(today) : null,
            user.Styles,
            user.Interests,
            user.Hobbies,
            user.FavoriteCategoryIds,
            user.CreatedAt,
            ratings is null ? null : Math.Round(ratings.Average, 1),
            ratings?.Count ?? 0);
    }
}
