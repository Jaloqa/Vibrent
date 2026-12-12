using System.Globalization;
using System.Net;
using Vibrent.Domain.Notifications;
using Vibrent.Infrastructure.Email;

namespace Vibrent.Api.Notifications;

internal sealed record NotificationEmailContext(
    NotificationType Type,
    string RecipientEmail,
    string RecipientName,
    Guid EventId,
    string EventTitle,
    DateTimeOffset StartsAt,
    string Address,
    string? ActorName);

internal static class NotificationEmail
{
    private static readonly TimeZoneInfo PolishTime = FindPolishTime();

    public static EmailMessage Compose(NotificationEmailContext context, string appUrl)
    {
        ArgumentNullException.ThrowIfNull(context);

        var title = context.EventTitle;
        var when = FormatTime(context.StartsAt);
        var actor = context.ActorName ?? "Uczestnik";
        var (subject, text, organizerLink) = context.Type switch
        {
            NotificationType.ApplicationReceived => (
                $"Nowe zgłoszenie: {title}",
                $"{actor} chce dołączyć do „{title}” ({when}). Zaakceptuj albo odrzuć zgłoszenie.",
                true),
            NotificationType.ApplicationAccepted => (
                $"Jesteś na liście: {title}",
                $"Organizator zaakceptował Twoje zgłoszenie do „{title}”. Widzimy się {when}, {context.Address}.",
                false),
            NotificationType.ApplicationRejected => (
                $"Zgłoszenie odrzucone: {title}",
                $"Organizator „{title}” wybrał tym razem inne osoby. W okolicy czekają kolejne wydarzenia.",
                false),
            NotificationType.ApplicationWithdrawn => (
                $"Wycofane zgłoszenie: {title}",
                $"{actor} rezygnuje z udziału w „{title}” ({when}).",
                true),
            NotificationType.EventCancelled => (
                $"Wydarzenie odwołane: {title}",
                $"Wydarzenie „{title}” zaplanowane na {when} zostało odwołane.",
                false),
            NotificationType.EventReminder => (
                $"Przypomnienie: {title}",
                $"„{title}” zaczyna się {when}, {context.Address}.",
                false),
            _ => throw new ArgumentOutOfRangeException(nameof(context), context.Type, "Unknown notification type."),
        };

        var baseUrl = appUrl.TrimEnd('/');
        var link = organizerLink
            ? $"{baseUrl}/#/app/organize/{context.EventId}"
            : $"{baseUrl}/#/app/meeting/{context.EventId}";
        var settings = $"{baseUrl}/#/app/profile";
        var greeting = $"Cześć {context.RecipientName},";
        var footer = "Nie chcesz dostawać takich wiadomości? Wyłącz powiadomienia e-mail w ustawieniach profilu";

        var textBody = $"{greeting}\n\n{text}\n\nOtwórz w Vibrent: {link}\n\n--\n{footer}: {settings}\n";
        var htmlBody =
            $"""
            <!DOCTYPE html>
            <html lang="pl">
            <body style="margin:0;padding:24px;background:#f6f5f8;font-family:Arial,Helvetica,sans-serif;color:#1d1b22">
              <div style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:16px;padding:28px">
                <p style="margin:0 0 4px;font-size:13px;font-weight:bold;letter-spacing:.08em;color:#7c3aed">VIBRENT</p>
                <h1 style="margin:0 0 16px;font-size:20px">{Html(subject)}</h1>
                <p style="margin:0 0 12px;font-size:15px">{Html(greeting)}</p>
                <p style="margin:0 0 24px;font-size:15px;line-height:1.5">{Html(text)}</p>
                <a href="{Html(link)}" style="display:inline-block;background:#7c3aed;color:#ffffff;text-decoration:none;font-weight:bold;padding:12px 20px;border-radius:999px">Otwórz w Vibrent</a>
                <p style="margin:28px 0 0;font-size:12px;color:#6b6575">{Html(footer)}: <a href="{Html(settings)}" style="color:#6b6575">ustawienia</a>.</p>
              </div>
            </body>
            </html>
            """;

        return new EmailMessage(context.RecipientEmail, context.RecipientName, subject, textBody, htmlBody);
    }

    public static string FormatTime(DateTimeOffset value) =>
        TimeZoneInfo.ConvertTime(value, PolishTime).ToString("dd.MM.yyyy, HH:mm", CultureInfo.InvariantCulture);

    private static string Html(string value) => WebUtility.HtmlEncode(value);

    private static TimeZoneInfo FindPolishTime()
    {
        try
        {
            return TimeZoneInfo.FindSystemTimeZoneById("Europe/Warsaw");
        }
        catch (TimeZoneNotFoundException)
        {
            return TimeZoneInfo.Utc;
        }
    }
}
