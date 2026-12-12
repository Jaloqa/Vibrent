using System.Security.Claims;
using MediatR;
using Vibrent.Api.Common;

namespace Vibrent.Api.Features.Chat.ListChatMessages;

internal static class ListChatMessagesEndpoint
{
    public static RouteHandlerBuilder MapListChatMessages(this IEndpointRouteBuilder routes) => routes
        .MapGet("/{eventId:guid}/messages", async (
            Guid eventId,
            ClaimsPrincipal principal,
            ISender sender,
            CancellationToken cancellationToken,
            string? cursor,
            int limit = ListChatMessagesQuery.DefaultLimit) =>
        {
            var query = new ListChatMessagesQuery(eventId, principal.GetUserId(), cursor, limit);
            var result = await sender.Send(query, cancellationToken);

            return result.IsSuccess ? Results.Ok(result.Value) : result.Error!.ToProblem();
        })
        .WithName("ListChatMessages")
        .RequireAuthorization(AuthorizationPolicies.User)
        .Produces<ChatMessagePageResponse>()
        .ProducesValidationProblem()
        .ProducesProblem(StatusCodes.Status401Unauthorized)
        .ProducesProblem(StatusCodes.Status403Forbidden)
        .ProducesProblem(StatusCodes.Status404NotFound);
}
