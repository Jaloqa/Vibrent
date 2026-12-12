using Shouldly;
using Vibrent.Domain.Notifications;

namespace Vibrent.Api.UnitTests.Domain;

public sealed class NotificationTests
{
    private static readonly DateTimeOffset Now = new(2026, 12, 12, 10, 0, 0, TimeSpan.Zero);

    [Fact]
    public void Should_StartUnreadWithPendingEmail_When_Created()
    {
        var notification = Notification.Create(Guid.CreateVersion7(), NotificationType.ApplicationAccepted, Guid.CreateVersion7(), null, Now);

        notification.ReadAt.ShouldBeNull();
        notification.EmailStatus.ShouldBe(EmailStatus.Pending);
    }

    [Fact]
    public void Should_KeepFirstReadTime_When_MarkedReadTwice()
    {
        var notification = Notification.Create(Guid.CreateVersion7(), NotificationType.ApplicationAccepted, Guid.CreateVersion7(), null, Now);

        notification.MarkRead(Now.AddMinutes(1));
        notification.MarkRead(Now.AddMinutes(5));

        notification.ReadAt.ShouldBe(Now.AddMinutes(1));
    }

    [Fact]
    public void Should_GiveUpOnEmail_When_SendingFailedTooOften()
    {
        var notification = Notification.Create(Guid.CreateVersion7(), NotificationType.EventReminder, Guid.CreateVersion7(), null, Now);

        for (var attempt = 1; attempt < Notification.MaxEmailAttempts; attempt++)
        {
            notification.MarkEmailFailed();
            notification.EmailStatus.ShouldBe(EmailStatus.Pending);
        }

        notification.MarkEmailFailed();
        notification.EmailStatus.ShouldBe(EmailStatus.Failed);
    }
}
