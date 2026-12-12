using MediatR;
using Vibrent.Api.Common.Pagination;

namespace Vibrent.Api.Features.Ratings.ListUserRatings;

public sealed record ListUserRatingsQuery(Guid UserId, int Page, int PageSize)
    : IRequest<PagedResponse<UserRatingResponse>>, IPagedQuery;
