using System.Security.Claims;
using MediatR;
using Vibrent.Api.Common;

namespace Vibrent.Api.Features.Notifications.MarkAllNotificationsRead;

internal static class MarkAllNotificationsReadEndpoint
{
    public static RouteHandlerBuilder MapMarkAllNotificationsRead(this IEndpointRouteBuilder routes) => routes
        .MapPost("/read-all", async (ClaimsPrincipal principal, ISender sender, CancellationToken cancellationToken) =>
        {
            await sender.Send(new MarkAllNotificationsReadCommand(principal.GetUserId()), cancellationToken);

            return Results.NoContent();
        })
        .WithName("MarkAllNotificationsRead")
        .RequireAuthorization(AuthorizationPolicies.User)
        .Produces(StatusCodes.Status204NoContent)
        .ProducesProblem(StatusCodes.Status401Unauthorized);
}
