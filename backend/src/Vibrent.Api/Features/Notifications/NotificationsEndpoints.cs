using Vibrent.Api.Features.Notifications.GetUnreadCount;
using Vibrent.Api.Features.Notifications.ListNotifications;
using Vibrent.Api.Features.Notifications.MarkAllNotificationsRead;
using Vibrent.Api.Features.Notifications.MarkNotificationRead;

namespace Vibrent.Api.Features.Notifications;

internal static class NotificationsEndpoints
{
    public static IEndpointRouteBuilder MapNotificationsEndpoints(this IEndpointRouteBuilder routes)
    {
        var group = routes.MapGroup("/notifications").WithTags("Notifications");
        group.MapListNotifications();
        group.MapGetUnreadCount();
        group.MapMarkNotificationRead();
        group.MapMarkAllNotificationsRead();

        return routes;
    }
}
