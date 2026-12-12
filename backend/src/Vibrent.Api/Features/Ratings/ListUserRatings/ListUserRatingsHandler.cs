using MediatR;
using Microsoft.EntityFrameworkCore;
using Vibrent.Api.Common.Pagination;
using Vibrent.Infrastructure.Persistence;

namespace Vibrent.Api.Features.Ratings.ListUserRatings;

internal sealed class ListUserRatingsHandler(AppDbContext dbContext)
    : IRequestHandler<ListUserRatingsQuery, PagedResponse<UserRatingResponse>>
{
    public Task<PagedResponse<UserRatingResponse>> Handle(ListUserRatingsQuery query, CancellationToken cancellationToken) =>
        (from rating in dbContext.Ratings.AsNoTracking()
         join rater in dbContext.Users on rating.RaterId equals rater.Id
         join @event in dbContext.Events on rating.EventId equals @event.Id
         where rating.RatedUserId == query.UserId && !rater.IsBlocked
         orderby rating.CreatedAt descending, rating.Id descending
         select new UserRatingResponse(
             rating.Id,
             rating.Score,
             rating.Comment,
             rating.CreatedAt,
             rater.Id,
             rater.DisplayName,
             rater.AvatarUrl,
             @event.Id,
             @event.Title))
        .ToPagedResponseAsync(query, cancellationToken);
}
