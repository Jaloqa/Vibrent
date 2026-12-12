using Microsoft.AspNetCore.SignalR;
using Vibrent.Api.Common;
using Vibrent.Api.Realtime;
using Vibrent.Domain.Notifications;
using Vibrent.Infrastructure.Persistence;

namespace Vibrent.Api.Notifications;

internal sealed class Notifier(AppDbContext dbContext, IHubContext<RealtimeHub> hubContext, AfterCommitActions afterCommit)
{
    private readonly HashSet<Guid> _recipients = [];

    public void Notify(Guid userId, NotificationType type, Guid eventId, Guid? actorId, DateTimeOffset now)
    {
        if (userId == actorId)
        {
            return;
        }

        dbContext.Notifications.Add(Notification.Create(userId, type, eventId, actorId, now));
        if (_recipients.Count == 0)
        {
            afterCommit.Add(PushAsync);
        }

        _recipients.Add(userId);
    }

    private async Task PushAsync(CancellationToken cancellationToken)
    {
        var groups = _recipients.Select(RealtimeGroups.User).ToList();
        _recipients.Clear();
        await hubContext.Clients.Groups(groups).NotificationsChangedAsync(cancellationToken);
    }
}
