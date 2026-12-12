using System.ComponentModel.DataAnnotations;

namespace Vibrent.Infrastructure.Email;

public sealed class EmailOptions
{
    public const string SectionName = "Email";

    [Required]
    public string Host { get; init; } = "localhost";

    [Range(1, 65535)]
    public int Port { get; init; } = 1025;

    public EmailSecurity Security { get; init; } = EmailSecurity.None;

    public string? Username { get; init; }

    public string? Password { get; init; }

    [Required]
    [EmailAddress]
    public string FromAddress { get; init; } = "no-reply@vibrent.local";

    [Required]
    public string FromName { get; init; } = "Vibrent";
}

public enum EmailSecurity
{
    None,
    StartTls,
    SslOnConnect,
}
