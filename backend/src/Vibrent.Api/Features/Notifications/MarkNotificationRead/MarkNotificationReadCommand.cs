using MediatR;
using Vibrent.Domain.Common;

namespace Vibrent.Api.Features.Notifications.MarkNotificationRead;

public sealed record MarkNotificationReadCommand(Guid NotificationId, Guid UserId) : IRequest<Result>, ICommand;
