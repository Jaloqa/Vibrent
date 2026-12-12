using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Vibrent.Api.Common;
using Vibrent.Api.Realtime;
using Vibrent.Domain.Events;
using Vibrent.Domain.Notifications;
using Vibrent.Infrastructure.Persistence;

namespace Vibrent.Api.Notifications;

internal sealed class EventReminderScheduler(
    AppDbContext dbContext,
    IHubContext<RealtimeHub> hubContext,
    IOptions<NotificationOptions> options,
    TimeProvider timeProvider)
{
    public async Task<int> ScheduleAsync(CancellationToken cancellationToken)
    {
        var now = timeProvider.GetUtcNow();
        var until = now.AddHours(options.Value.ReminderHoursBefore);
        var events = await dbContext.Events.AsNoTracking()
            .Where(@event => @event.Status == EventStatus.Active && @event.StartsAt > now && @event.StartsAt <= until)
            .ToListAsync(cancellationToken);

        var recipients = new List<Guid>();
        foreach (var @event in events)
        {
            var attendees = await dbContext.AttendeeIdsAsync(@event, cancellationToken);
            var reminded = await dbContext.Notifications
                .Where(notification => notification.EventId == @event.Id && notification.Type == NotificationType.EventReminder)
                .Select(notification => notification.UserId)
                .ToListAsync(cancellationToken);
            foreach (var userId in attendees.Except(reminded))
            {
                dbContext.Notifications.Add(Notification.Create(userId, NotificationType.EventReminder, @event.Id, null, now));
                recipients.Add(userId);
            }
        }

        if (recipients.Count == 0)
        {
            return 0;
        }

        await dbContext.SaveChangesAsync(cancellationToken);
        await hubContext.Clients.Groups(recipients.Distinct().Select(RealtimeGroups.User).ToList())
            .NotificationsChangedAsync(cancellationToken);

        return recipients.Count;
    }
}
