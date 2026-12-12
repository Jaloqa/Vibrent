namespace Vibrent.Domain.Notifications;

public sealed class Notification
{
    public const int MaxEmailAttempts = 5;

    private Notification()
    {
    }

    public Guid Id { get; private set; }

    public Guid UserId { get; private set; }

    public NotificationType Type { get; private set; }

    public Guid EventId { get; private set; }

    public Guid? ActorId { get; private set; }

    public DateTimeOffset CreatedAt { get; private set; }

    public DateTimeOffset? ReadAt { get; private set; }

    public EmailStatus EmailStatus { get; private set; }

    public int EmailAttempts { get; private set; }

    public DateTimeOffset? EmailSentAt { get; private set; }

    public static Notification Create(Guid userId, NotificationType type, Guid eventId, Guid? actorId, DateTimeOffset now) => new()
    {
        Id = Guid.CreateVersion7(now),
        UserId = userId,
        Type = type,
        EventId = eventId,
        ActorId = actorId,
        CreatedAt = now,
        EmailStatus = EmailStatus.Pending,
    };

    public void MarkRead(DateTimeOffset now) => ReadAt ??= now;

    public void MarkEmailSent(DateTimeOffset now)
    {
        EmailStatus = EmailStatus.Sent;
        EmailSentAt = now;
        EmailAttempts++;
    }

    public void MarkEmailFailed()
    {
        EmailAttempts++;
        if (EmailAttempts >= MaxEmailAttempts)
        {
            EmailStatus = EmailStatus.Failed;
        }
    }

    public void SkipEmail() => EmailStatus = EmailStatus.Skipped;
}
