using System.ComponentModel.DataAnnotations;

namespace Vibrent.Api.Notifications;

internal sealed class NotificationOptions
{
    public const string SectionName = "Notifications";

    public bool WorkerEnabled { get; init; } = true;

    [Range(1, 3600)]
    public int WorkerIntervalSeconds { get; init; } = 10;

    [Required]
    [Url]
    public string AppUrl { get; init; } = "http://localhost:3000";

    [Range(1, 168)]
    public int ReminderHoursBefore { get; init; } = 24;
}
