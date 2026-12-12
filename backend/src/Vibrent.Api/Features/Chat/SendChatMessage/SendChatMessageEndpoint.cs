using System.Security.Claims;
using MediatR;
using Vibrent.Api.Common;

namespace Vibrent.Api.Features.Chat.SendChatMessage;

internal static class SendChatMessageEndpoint
{
    public static RouteHandlerBuilder MapSendChatMessage(this IEndpointRouteBuilder routes) => routes
        .MapPost("/{eventId:guid}/messages", async (
            Guid eventId,
            SendChatMessageRequest request,
            ClaimsPrincipal principal,
            ISender sender,
            CancellationToken cancellationToken) =>
        {
            var command = new SendChatMessageCommand(eventId, principal.GetUserId(), request.Text);
            var result = await sender.Send(command, cancellationToken);

            return result.IsSuccess
                ? Results.Created((string?)null, result.Value)
                : result.Error!.ToProblem();
        })
        .WithName("SendChatMessage")
        .RequireAuthorization(AuthorizationPolicies.User)
        .Produces<ChatMessageResponse>(StatusCodes.Status201Created)
        .ProducesValidationProblem()
        .ProducesProblem(StatusCodes.Status401Unauthorized)
        .ProducesProblem(StatusCodes.Status403Forbidden)
        .ProducesProblem(StatusCodes.Status404NotFound)
        .ProducesProblem(StatusCodes.Status409Conflict);

    public sealed record SendChatMessageRequest(string Text);
}
