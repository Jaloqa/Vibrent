using Shouldly;
using Vibrent.Api.Notifications;
using Vibrent.Domain.Notifications;

namespace Vibrent.Api.UnitTests.Notifications;

public sealed class NotificationEmailTests
{
    private static readonly Guid EventId = Guid.CreateVersion7();

    [Fact]
    public void Should_LinkOrganizerToApplications_When_SomeoneApplied()
    {
        var email = NotificationEmail.Compose(Context(NotificationType.ApplicationReceived), "https://vibrent.example/");

        email.Subject.ShouldBe("Nowe zgłoszenie: Planszówki");
        email.TextBody.ShouldContain("Kuba chce dołączyć do „Planszówki”");
        email.TextBody.ShouldContain($"https://vibrent.example/#/app/organize/{EventId}");
        email.ToAddress.ShouldBe("ola@example.com");
    }

    [Fact]
    public void Should_ShowPolishLocalTime_When_EventIsInWinter()
    {
        var email = NotificationEmail.Compose(Context(NotificationType.EventReminder), "https://vibrent.example");

        email.TextBody.ShouldContain("12.12.2026, 19:30");
        email.TextBody.ShouldContain($"https://vibrent.example/#/app/meeting/{EventId}");
    }

    [Fact]
    public void Should_EscapeHtml_When_TitleContainsMarkup()
    {
        var email = NotificationEmail.Compose(
            Context(NotificationType.EventCancelled) with { EventTitle = "<script>alert(1)</script>" },
            "https://vibrent.example");

        email.HtmlBody.ShouldNotContain("<script>");
        email.HtmlBody.ShouldContain("&lt;script&gt;");
    }

    private static NotificationEmailContext Context(NotificationType type) => new(
        type,
        "ola@example.com",
        "Ola",
        EventId,
        "Planszówki",
        new DateTimeOffset(2026, 12, 12, 18, 30, 0, TimeSpan.Zero),
        "Rynek Główny 1, Kraków",
        "Kuba");
}
