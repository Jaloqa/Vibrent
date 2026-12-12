using MediatR;
using Vibrent.Domain.Common;

namespace Vibrent.Api.Features.Chat.ListChatMessages;

public sealed record ListChatMessagesQuery(Guid EventId, Guid UserId, string? Cursor, int Limit)
    : IRequest<Result<ChatMessagePageResponse>>
{
    public const int DefaultLimit = 50;

    public const int MaxLimit = 100;
}

public sealed record ChatMessagePageResponse(IReadOnlyList<ChatMessageResponse> Items, string? NextCursor);
