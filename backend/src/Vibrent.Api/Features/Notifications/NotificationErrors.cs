using Vibrent.Domain.Common;

namespace Vibrent.Api.Features.Notifications;

internal static class NotificationErrors
{
    public static readonly Error NotFound = Error.NotFound("Notification.NotFound", "The notification was not found.");
}
