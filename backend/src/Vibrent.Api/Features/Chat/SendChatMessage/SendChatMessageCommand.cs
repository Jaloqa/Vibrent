using MediatR;
using Vibrent.Domain.Common;

namespace Vibrent.Api.Features.Chat.SendChatMessage;

public sealed record SendChatMessageCommand(Guid EventId, Guid SenderId, string Text)
    : IRequest<Result<ChatMessageResponse>>, ICommand;
