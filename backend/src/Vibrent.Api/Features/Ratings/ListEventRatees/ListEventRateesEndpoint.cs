using System.Security.Claims;
using MediatR;
using Vibrent.Api.Common;

namespace Vibrent.Api.Features.Ratings.ListEventRatees;

internal static class ListEventRateesEndpoint
{
    public static RouteHandlerBuilder MapListEventRatees(this IEndpointRouteBuilder routes) => routes
        .MapGet("/{eventId:guid}/ratings/mine", async (
            Guid eventId,
            ClaimsPrincipal principal,
            ISender sender,
            CancellationToken cancellationToken) =>
        {
            var result = await sender.Send(new ListEventRateesQuery(eventId, principal.GetUserId()), cancellationToken);

            return result.IsSuccess
                ? Results.Ok(result.Value)
                : result.Error!.ToProblem();
        })
        .WithName("ListEventRatees")
        .RequireAuthorization(AuthorizationPolicies.User)
        .Produces<EventRateesResponse>()
        .ProducesProblem(StatusCodes.Status401Unauthorized)
        .ProducesProblem(StatusCodes.Status403Forbidden)
        .ProducesProblem(StatusCodes.Status404NotFound);
}
