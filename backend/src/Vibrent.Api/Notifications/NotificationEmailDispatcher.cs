using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Vibrent.Domain.Notifications;
using Vibrent.Infrastructure.Email;
using Vibrent.Infrastructure.Persistence;

namespace Vibrent.Api.Notifications;

internal sealed partial class NotificationEmailDispatcher(
    AppDbContext dbContext,
    IEmailSender emailSender,
    IOptions<NotificationOptions> options,
    TimeProvider timeProvider,
    ILogger<NotificationEmailDispatcher> logger)
{
    private const int BatchSize = 50;

    private static readonly TimeSpan StaleAfter = TimeSpan.FromDays(2);

    public async Task<int> DispatchAsync(CancellationToken cancellationToken)
    {
        var pending = await dbContext.Notifications
            .Where(notification => notification.EmailStatus == EmailStatus.Pending)
            .OrderBy(notification => notification.CreatedAt)
            .Take(BatchSize)
            .ToListAsync(cancellationToken);
        if (pending.Count == 0)
        {
            return 0;
        }

        var userIds = pending.Select(notification => notification.UserId)
            .Concat(pending.Where(notification => notification.ActorId.HasValue).Select(notification => notification.ActorId!.Value))
            .Distinct()
            .ToList();
        var users = await dbContext.Users.AsNoTracking()
            .Where(user => userIds.Contains(user.Id))
            .Select(user => new { user.Id, user.Email, user.DisplayName, user.EmailNotifications, user.IsBlocked })
            .ToDictionaryAsync(user => user.Id, cancellationToken);
        var eventIds = pending.Select(notification => notification.EventId).Distinct().ToList();
        var events = await dbContext.Events.AsNoTracking()
            .Where(@event => eventIds.Contains(@event.Id))
            .Select(@event => new { @event.Id, @event.Title, @event.StartsAt, @event.Address })
            .ToDictionaryAsync(@event => @event.Id, cancellationToken);

        var now = timeProvider.GetUtcNow();
        var sent = 0;
        foreach (var notification in pending)
        {
            var recipient = users[notification.UserId];
            if (!recipient.EmailNotifications || recipient.IsBlocked || now - notification.CreatedAt > StaleAfter)
            {
                notification.SkipEmail();
                continue;
            }

            var @event = events[notification.EventId];
            var actorName = notification.ActorId is { } actorId && users.TryGetValue(actorId, out var actor) ? actor.DisplayName : null;
            var message = NotificationEmail.Compose(
                new NotificationEmailContext(
                    notification.Type,
                    recipient.Email,
                    recipient.DisplayName,
                    @event.Id,
                    @event.Title,
                    @event.StartsAt,
                    @event.Address,
                    actorName),
                options.Value.AppUrl);

            try
            {
                await emailSender.SendAsync(message, cancellationToken);
                notification.MarkEmailSent(now);
                sent++;
            }
            catch (Exception exception) when (exception is not OperationCanceledException)
            {
                notification.MarkEmailFailed();
                SendFailed(logger, notification.Id, exception);
                break;
            }
        }

        await dbContext.SaveChangesAsync(cancellationToken);

        return sent;
    }

    [LoggerMessage(Level = LogLevel.Warning, Message = "Sending the e-mail for notification {NotificationId} failed")]
    private static partial void SendFailed(ILogger logger, Guid notificationId, Exception exception);
}
