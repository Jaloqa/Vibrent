using MediatR;

namespace Vibrent.Api.Features.Notifications.GetUnreadCount;

public sealed record GetUnreadCountQuery(Guid UserId) : IRequest<UnreadCountResponse>;

public sealed record UnreadCountResponse(int Count);
