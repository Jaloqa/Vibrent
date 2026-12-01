using System.Security.Claims;
using MediatR;
using Vibrent.Api.Common;

namespace Vibrent.Api.Features.Users.ChangeAvatar;

internal static class ChangeAvatarEndpoint
{
    public static RouteHandlerBuilder MapChangeAvatar(this IEndpointRouteBuilder routes) => routes
        .MapPut("/me/avatar", async (
            IFormFile file,
            ClaimsPrincipal principal,
            ISender sender,
            CancellationToken cancellationToken) =>
        {
            await using var content = file.OpenReadStream();
            var result = await sender.Send(new ChangeAvatarCommand(principal.GetUserId(), content, file.Length), cancellationToken);

            return result.IsSuccess
                ? Results.Ok(result.Value)
                : result.Error!.ToProblem();
        })
        .WithName("ChangeMyAvatar")
        .RequireAuthorization(AuthorizationPolicies.User)
        .DisableAntiforgery()
        .Accepts<IFormFile>("multipart/form-data")
        .Produces<ProfileResponse>()
        .ProducesValidationProblem()
        .ProducesProblem(StatusCodes.Status401Unauthorized);
}
