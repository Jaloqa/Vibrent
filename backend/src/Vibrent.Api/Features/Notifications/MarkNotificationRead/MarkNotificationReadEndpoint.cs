using System.Security.Claims;
using MediatR;
using Vibrent.Api.Common;

namespace Vibrent.Api.Features.Notifications.MarkNotificationRead;

internal static class MarkNotificationReadEndpoint
{
    public static RouteHandlerBuilder MapMarkNotificationRead(this IEndpointRouteBuilder routes) => routes
        .MapPost("/{notificationId:guid}/read", async (
            Guid notificationId,
            ClaimsPrincipal principal,
            ISender sender,
            CancellationToken cancellationToken) =>
        {
            var result = await sender.Send(new MarkNotificationReadCommand(notificationId, principal.GetUserId()), cancellationToken);

            return result.IsSuccess ? Results.NoContent() : result.Error!.ToProblem();
        })
        .WithName("MarkNotificationRead")
        .RequireAuthorization(AuthorizationPolicies.User)
        .Produces(StatusCodes.Status204NoContent)
        .ProducesProblem(StatusCodes.Status401Unauthorized)
        .ProducesProblem(StatusCodes.Status404NotFound);
}
