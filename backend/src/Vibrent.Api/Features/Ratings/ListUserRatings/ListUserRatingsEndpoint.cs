using MediatR;
using Vibrent.Api.Common;
using Vibrent.Api.Common.Pagination;

namespace Vibrent.Api.Features.Ratings.ListUserRatings;

internal static class ListUserRatingsEndpoint
{
    public static RouteHandlerBuilder MapListUserRatings(this IEndpointRouteBuilder routes) => routes
        .MapGet("/{userId:guid}/ratings", async (
            Guid userId,
            ISender sender,
            CancellationToken cancellationToken,
            int page = PaginationExtensions.DefaultPage,
            int pageSize = PaginationExtensions.DefaultPageSize) =>
            Results.Ok(await sender.Send(new ListUserRatingsQuery(userId, page, pageSize), cancellationToken)))
        .WithName("ListUserRatings")
        .RequireAuthorization(AuthorizationPolicies.User)
        .Produces<PagedResponse<UserRatingResponse>>()
        .ProducesValidationProblem()
        .ProducesProblem(StatusCodes.Status401Unauthorized);
}
