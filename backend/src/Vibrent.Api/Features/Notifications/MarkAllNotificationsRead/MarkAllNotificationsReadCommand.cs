using MediatR;
using Vibrent.Domain.Common;

namespace Vibrent.Api.Features.Notifications.MarkAllNotificationsRead;

public sealed record MarkAllNotificationsReadCommand(Guid UserId) : IRequest<Result>, ICommand;
