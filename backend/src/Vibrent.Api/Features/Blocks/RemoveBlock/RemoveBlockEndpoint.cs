using System.Security.Claims;
using MediatR;
using Vibrent.Api.Common;

namespace Vibrent.Api.Features.Blocks.RemoveBlock;

internal static class RemoveBlockEndpoint
{
    public static RouteHandlerBuilder MapRemoveBlock(this IEndpointRouteBuilder routes) => routes
        .MapDelete("/{userId:guid}", async (
            Guid userId,
            ClaimsPrincipal principal,
            ISender sender,
            CancellationToken cancellationToken) =>
        {
            await sender.Send(new RemoveBlockCommand(principal.GetUserId(), userId), cancellationToken);

            return Results.NoContent();
        })
        .WithName("RemoveUserBlock")
        .RequireAuthorization(AuthorizationPolicies.User)
        .Produces(StatusCodes.Status204NoContent)
        .ProducesProblem(StatusCodes.Status401Unauthorized);
}
