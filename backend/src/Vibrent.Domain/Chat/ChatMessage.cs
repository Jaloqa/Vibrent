using Vibrent.Domain.Common;
using Vibrent.Domain.Events;

namespace Vibrent.Domain.Chat;

public sealed class ChatMessage
{
    public const int MaxLength = 1000;

    private ChatMessage()
    {
    }

    public Guid Id { get; private set; }

    public Guid EventId { get; private set; }

    public Guid SenderId { get; private set; }

    public string Text { get; private set; } = string.Empty;

    public DateTimeOffset SentAt { get; private set; }

    public static bool CanRead(IReadOnlySet<Guid> attendeeIds, Guid userId)
    {
        ArgumentNullException.ThrowIfNull(attendeeIds);

        return attendeeIds.Contains(userId);
    }

    public static Result<ChatMessage> Send(
        Event forEvent,
        IReadOnlySet<Guid> attendeeIds,
        Guid senderId,
        string text,
        DateTimeOffset now)
    {
        ArgumentNullException.ThrowIfNull(forEvent);
        ArgumentException.ThrowIfNullOrWhiteSpace(text);
        ArgumentOutOfRangeException.ThrowIfGreaterThan(text.Length, MaxLength);

        if (!CanRead(attendeeIds, senderId))
        {
            return ChatErrors.NotParticipant;
        }

        if (forEvent.Status == EventStatus.Cancelled)
        {
            return ChatErrors.EventCancelled;
        }

        return new ChatMessage
        {
            Id = Guid.CreateVersion7(now),
            EventId = forEvent.Id,
            SenderId = senderId,
            Text = text,
            SentAt = now,
        };
    }
}
