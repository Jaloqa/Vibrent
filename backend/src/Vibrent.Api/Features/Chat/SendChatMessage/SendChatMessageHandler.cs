using MediatR;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using Vibrent.Api.Common;
using Vibrent.Api.Realtime;
using Vibrent.Domain.Chat;
using Vibrent.Domain.Common;
using Vibrent.Domain.Events;
using Vibrent.Infrastructure.Persistence;

namespace Vibrent.Api.Features.Chat.SendChatMessage;

internal sealed class SendChatMessageHandler(
    AppDbContext dbContext,
    TimeProvider timeProvider,
    IHubContext<RealtimeHub> hubContext)
    : IRequestHandler<SendChatMessageCommand, Result<ChatMessageResponse>>
{
    public async Task<Result<ChatMessageResponse>> Handle(SendChatMessageCommand command, CancellationToken cancellationToken)
    {
        var @event = await dbContext.Events.AsNoTracking()
            .SingleOrDefaultAsync(candidate => candidate.Id == command.EventId, cancellationToken);
        if (@event is null)
        {
            return EventErrors.NotFound;
        }

        var attendees = await dbContext.AttendeeIdsAsync(@event, cancellationToken);
        var message = ChatMessage.Send(@event, attendees, command.SenderId, command.Text.Trim(), timeProvider.GetUtcNow());
        if (message.IsFailure)
        {
            return message.Error!;
        }

        dbContext.ChatMessages.Add(message.Value);
        await dbContext.SaveChangesAsync(cancellationToken);

        var sender = await dbContext.Users.AsNoTracking()
            .Where(user => user.Id == command.SenderId)
            .Select(user => new { user.DisplayName, user.AvatarUrl })
            .SingleAsync(cancellationToken);
        var saved = message.Value;
        var response = new ChatMessageResponse(
            saved.Id,
            saved.EventId,
            saved.SenderId,
            sender.DisplayName,
            sender.AvatarUrl,
            saved.Text,
            saved.SentAt);

        await hubContext.Clients.Group(RealtimeGroups.EventChat(saved.EventId))
            .SendAsync(RealtimeMethods.ChatMessageReceived, response, cancellationToken);

        return response;
    }
}
