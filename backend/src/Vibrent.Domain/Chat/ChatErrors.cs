using Vibrent.Domain.Common;

namespace Vibrent.Domain.Chat;

public static class ChatErrors
{
    public static readonly Error NotParticipant =
        Error.Forbidden("Chat.NotParticipant", "Only the organizer and accepted participants can use the event chat.");

    public static readonly Error EventCancelled =
        Error.Conflict("Chat.EventCancelled", "Messages cannot be sent in the chat of a cancelled event.");
}
