namespace Vibrent.Infrastructure.Email;

public interface IEmailSender
{
    Task SendAsync(EmailMessage message, CancellationToken cancellationToken);
}

public sealed record EmailMessage(string ToAddress, string ToName, string Subject, string TextBody, string HtmlBody);
