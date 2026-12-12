using Vibrent.Api.Features.Chat.ListChatMessages;
using Vibrent.Api.Features.Chat.SendChatMessage;

namespace Vibrent.Api.Features.Chat;

internal static class ChatEndpoints
{
    public static IEndpointRouteBuilder MapChatEndpoints(this IEndpointRouteBuilder routes)
    {
        var events = routes.MapGroup("/events").WithTags("Chat");
        events.MapListChatMessages();
        events.MapSendChatMessage();

        return routes;
    }
}
