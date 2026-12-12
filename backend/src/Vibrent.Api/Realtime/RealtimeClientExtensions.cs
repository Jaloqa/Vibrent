using Microsoft.AspNetCore.SignalR;

namespace Vibrent.Api.Realtime;

internal static class RealtimeClientExtensions
{
    public static Task NotificationsChangedAsync(this IClientProxy clients, CancellationToken cancellationToken) =>
        clients.SendAsync(RealtimeMethods.NotificationsChanged, cancellationToken);
}
