using System.Collections.Concurrent;
using Vibrent.Infrastructure.Email;

namespace Vibrent.Api.IntegrationTests;

public sealed class RecordingEmailSender : IEmailSender
{
    private readonly ConcurrentQueue<EmailMessage> _sent = new();

    public IReadOnlyList<EmailMessage> SentTo(string address) =>
        _sent.Where(message => string.Equals(message.ToAddress, address, StringComparison.OrdinalIgnoreCase)).ToList();

    public Task SendAsync(EmailMessage message, CancellationToken cancellationToken)
    {
        _sent.Enqueue(message);
        return Task.CompletedTask;
    }
}
