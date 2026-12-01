using System.Security.Claims;
using MediatR;
using Vibrent.Api.Common;

namespace Vibrent.Api.Features.Events.ChangeEventImage;

internal static class ChangeEventImageEndpoint
{
    public static RouteHandlerBuilder MapChangeEventImage(this IEndpointRouteBuilder routes) => routes
        .MapPut("/{eventId:guid}/image", async (
            Guid eventId,
            IFormFile file,
            ClaimsPrincipal principal,
            ISender sender,
            CancellationToken cancellationToken) =>
        {
            await using var content = file.OpenReadStream();
            var command = new ChangeEventImageCommand(eventId, principal.GetUserId(), content, file.Length);
            var result = await sender.Send(command, cancellationToken);

            return result.IsSuccess
                ? Results.Ok(result.Value)
                : result.Error!.ToProblem();
        })
        .WithName("ChangeEventImage")
        .RequireAuthorization(AuthorizationPolicies.User)
        .DisableAntiforgery()
        .Accepts<IFormFile>("multipart/form-data")
        .Produces<EventResponse>()
        .ProducesValidationProblem()
        .ProducesProblem(StatusCodes.Status401Unauthorized)
        .ProducesProblem(StatusCodes.Status403Forbidden)
        .ProducesProblem(StatusCodes.Status404NotFound)
        .ProducesProblem(StatusCodes.Status409Conflict);
}
