using MediatR;
using Microsoft.EntityFrameworkCore;
using Vibrent.Api.Common.Pagination;
using Vibrent.Infrastructure.Persistence;

namespace Vibrent.Api.Features.Notifications.ListNotifications;

internal sealed class ListNotificationsHandler(AppDbContext dbContext)
    : IRequestHandler<ListNotificationsQuery, PagedResponse<NotificationResponse>>
{
    public Task<PagedResponse<NotificationResponse>> Handle(ListNotificationsQuery query, CancellationToken cancellationToken) =>
        (from notification in dbContext.Notifications.AsNoTracking()
         join @event in dbContext.Events on notification.EventId equals @event.Id
         join actor in dbContext.Users on notification.ActorId equals actor.Id into actors
         from actor in actors.DefaultIfEmpty()
         where notification.UserId == query.UserId
         orderby notification.CreatedAt descending, notification.Id descending
         select new NotificationResponse(
             notification.Id,
             notification.Type,
             @event.Id,
             @event.Title,
             @event.StartsAt,
             notification.ActorId,
             actor == null ? null : actor.DisplayName,
             actor == null ? null : actor.AvatarUrl,
             notification.CreatedAt,
             notification.ReadAt))
        .ToPagedResponseAsync(query, cancellationToken);
}
