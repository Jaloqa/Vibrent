using MediatR;
using Microsoft.EntityFrameworkCore;
using Vibrent.Api.Common;
using Vibrent.Domain.Chat;
using Vibrent.Domain.Common;
using Vibrent.Domain.Events;
using Vibrent.Infrastructure.Persistence;

namespace Vibrent.Api.Features.Chat.ListChatMessages;

internal sealed class ListChatMessagesHandler(AppDbContext dbContext)
    : IRequestHandler<ListChatMessagesQuery, Result<ChatMessagePageResponse>>
{
    public async Task<Result<ChatMessagePageResponse>> Handle(ListChatMessagesQuery query, CancellationToken cancellationToken)
    {
        var @event = await dbContext.Events.AsNoTracking()
            .SingleOrDefaultAsync(candidate => candidate.Id == query.EventId, cancellationToken);
        if (@event is null)
        {
            return EventErrors.NotFound;
        }

        var attendees = await dbContext.AttendeeIdsAsync(@event, cancellationToken);
        if (!ChatMessage.CanRead(attendees, query.UserId))
        {
            return ChatErrors.NotParticipant;
        }

        var messages = dbContext.ChatMessages.AsNoTracking().Where(message => message.EventId == query.EventId);
        if (query.Cursor is not null && ChatCursor.TryDecode(query.Cursor, out var cursor))
        {
            messages = messages.Where(message =>
                message.SentAt < cursor.SentAt || (message.SentAt == cursor.SentAt && message.Id.CompareTo(cursor.Id) < 0));
        }

        var page = await (
            from message in messages
            join sender in dbContext.Users on message.SenderId equals sender.Id
            orderby message.SentAt descending, message.Id descending
            select new ChatMessageResponse(
                message.Id,
                message.EventId,
                message.SenderId,
                sender.DisplayName,
                sender.AvatarUrl,
                message.Text,
                message.SentAt))
            .Take(query.Limit + 1)
            .ToListAsync(cancellationToken);

        var hasMore = page.Count > query.Limit;
        var items = page.Take(query.Limit).ToList();
        var nextCursor = hasMore ? new ChatCursor(items[^1].SentAt, items[^1].Id).Encode() : null;

        return new ChatMessagePageResponse(items, nextCursor);
    }
}
