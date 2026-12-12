using Vibrent.Domain.Common;

namespace Vibrent.Domain.Reports;

public sealed class Report
{
    private Report()
    {
    }

    public Guid Id { get; private set; }

    public Guid ReporterId { get; private set; }

    public Guid? TargetUserId { get; private set; }

    public Guid? TargetEventId { get; private set; }

    public ReportReason Reason { get; private set; }

    public string? Details { get; private set; }

    public ReportStatus Status { get; private set; }

    public DateTimeOffset CreatedAt { get; private set; }

    public DateTimeOffset? ClosedAt { get; private set; }

    public Guid? ClosedById { get; private set; }

    public string? Resolution { get; private set; }

    public static Result<Report> AgainstUser(Guid reporterId, Guid targetUserId, ReportReason reason, string? details, DateTimeOffset now) =>
        reporterId == targetUserId
            ? ReportErrors.CannotReportSelf
            : Create(reporterId, targetUserId, null, reason, details, now);

    public static Result<Report> AgainstEvent(
        Guid reporterId,
        Guid eventId,
        Guid organizerId,
        ReportReason reason,
        string? details,
        DateTimeOffset now) =>
        reporterId == organizerId
            ? ReportErrors.CannotReportSelf
            : Create(reporterId, null, eventId, reason, details, now);

    public Result Resolve(Guid adminId, string? resolution, DateTimeOffset now) => Close(ReportStatus.Resolved, adminId, resolution, now);

    public Result Dismiss(Guid adminId, string? resolution, DateTimeOffset now) => Close(ReportStatus.Dismissed, adminId, resolution, now);

    private static Report Create(Guid reporterId, Guid? userId, Guid? eventId, ReportReason reason, string? details, DateTimeOffset now) => new()
    {
        Id = Guid.CreateVersion7(now),
        ReporterId = reporterId,
        TargetUserId = userId,
        TargetEventId = eventId,
        Reason = reason,
        Details = details,
        Status = ReportStatus.Open,
        CreatedAt = now,
    };

    private Result Close(ReportStatus status, Guid adminId, string? resolution, DateTimeOffset now)
    {
        if (Status != ReportStatus.Open)
        {
            return ReportErrors.AlreadyClosed;
        }

        Status = status;
        ClosedById = adminId;
        ClosedAt = now;
        Resolution = resolution;

        return Result.Success();
    }
}
