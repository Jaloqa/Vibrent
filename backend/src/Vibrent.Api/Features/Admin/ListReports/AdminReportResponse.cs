using Vibrent.Api.Common;
using Vibrent.Domain.Reports;

namespace Vibrent.Api.Features.Admin.ListReports;

public sealed record AdminReportResponse(
    Guid Id,
    ReportReason Reason,
    string? Details,
    ReportStatus Status,
    DateTimeOffset CreatedAt,
    Guid ReporterId,
    string ReporterName,
    Guid? TargetUserId,
    string? TargetUserName,
    bool? TargetUserBlocked,
    Guid? TargetEventId,
    string? TargetEventTitle,
    EventState? TargetEventStatus,
    int OpenReportsAboutTarget,
    DateTimeOffset? ClosedAt,
    string? Resolution);
