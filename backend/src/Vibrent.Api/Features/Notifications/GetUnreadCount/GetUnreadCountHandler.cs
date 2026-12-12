using MediatR;
using Microsoft.EntityFrameworkCore;
using Vibrent.Infrastructure.Persistence;

namespace Vibrent.Api.Features.Notifications.GetUnreadCount;

internal sealed class GetUnreadCountHandler(AppDbContext dbContext) : IRequestHandler<GetUnreadCountQuery, UnreadCountResponse>
{
    public async Task<UnreadCountResponse> Handle(GetUnreadCountQuery query, CancellationToken cancellationToken) =>
        new(await dbContext.Notifications.CountAsync(
            notification => notification.UserId == query.UserId && notification.ReadAt == null,
            cancellationToken));
}
