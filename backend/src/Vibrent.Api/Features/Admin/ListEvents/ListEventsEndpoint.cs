using MediatR;
using Vibrent.Api.Common;
using Vibrent.Api.Common.Pagination;

namespace Vibrent.Api.Features.Admin.ListEvents;

internal static class ListEventsEndpoint
{
    public static RouteHandlerBuilder MapListEvents(this IEndpointRouteBuilder routes) => routes
        .MapGet("/events", async (
            ISender sender,
            CancellationToken cancellationToken,
            string? search,
            int page = PaginationExtensions.DefaultPage,
            int pageSize = PaginationExtensions.DefaultPageSize) =>
            Results.Ok(await sender.Send(new ListEventsQuery(search, page, pageSize), cancellationToken)))
        .WithName("ListEventsForAdmin")
        .RequireAuthorization(AuthorizationPolicies.Admin)
        .Produces<PagedResponse<AdminEventResponse>>()
        .ProducesValidationProblem()
        .ProducesProblem(StatusCodes.Status401Unauthorized)
        .ProducesProblem(StatusCodes.Status403Forbidden);
}
