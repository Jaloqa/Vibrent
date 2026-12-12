using System.Security.Claims;
using MediatR;
using Vibrent.Api.Common;

namespace Vibrent.Api.Features.Notifications.GetUnreadCount;

internal static class GetUnreadCountEndpoint
{
    public static RouteHandlerBuilder MapGetUnreadCount(this IEndpointRouteBuilder routes) => routes
        .MapGet("/unread-count", async (ClaimsPrincipal principal, ISender sender, CancellationToken cancellationToken) =>
            Results.Ok(await sender.Send(new GetUnreadCountQuery(principal.GetUserId()), cancellationToken)))
        .WithName("GetUnreadNotificationCount")
        .RequireAuthorization(AuthorizationPolicies.User)
        .Produces<UnreadCountResponse>()
        .ProducesProblem(StatusCodes.Status401Unauthorized);
}
