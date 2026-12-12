namespace Vibrent.Api.Features.Chat;

public sealed record ChatMessageResponse(
    Guid Id,
    Guid EventId,
    Guid SenderId,
    string SenderName,
    string? SenderAvatarUrl,
    string Text,
    DateTimeOffset SentAt);
