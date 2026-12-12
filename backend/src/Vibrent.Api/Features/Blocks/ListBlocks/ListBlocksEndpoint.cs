using System.Security.Claims;
using MediatR;
using Vibrent.Api.Common;
using Vibrent.Api.Common.Pagination;

namespace Vibrent.Api.Features.Blocks.ListBlocks;

internal static class ListBlocksEndpoint
{
    public static RouteHandlerBuilder MapListBlocks(this IEndpointRouteBuilder routes) => routes
        .MapGet("/", async (
            ClaimsPrincipal principal,
            ISender sender,
            CancellationToken cancellationToken,
            int page = PaginationExtensions.DefaultPage,
            int pageSize = PaginationExtensions.DefaultPageSize) =>
            Results.Ok(await sender.Send(new ListBlocksQuery(principal.GetUserId(), page, pageSize), cancellationToken)))
        .WithName("ListMyBlocks")
        .RequireAuthorization(AuthorizationPolicies.User)
        .Produces<PagedResponse<BlockedUserResponse>>()
        .ProducesValidationProblem()
        .ProducesProblem(StatusCodes.Status401Unauthorized);
}
