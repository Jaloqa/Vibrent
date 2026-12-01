using System.Security.Claims;
using MediatR;
using Vibrent.Api.Common;

namespace Vibrent.Api.Features.Users.RemoveAvatar;

internal static class RemoveAvatarEndpoint
{
    public static RouteHandlerBuilder MapRemoveAvatar(this IEndpointRouteBuilder routes) => routes
        .MapDelete("/me/avatar", async (ClaimsPrincipal principal, ISender sender, CancellationToken cancellationToken) =>
        {
            var result = await sender.Send(new RemoveAvatarCommand(principal.GetUserId()), cancellationToken);

            return result.IsSuccess
                ? Results.NoContent()
                : result.Error!.ToProblem();
        })
        .WithName("RemoveMyAvatar")
        .RequireAuthorization(AuthorizationPolicies.User)
        .Produces(StatusCodes.Status204NoContent)
        .ProducesProblem(StatusCodes.Status401Unauthorized);
}
