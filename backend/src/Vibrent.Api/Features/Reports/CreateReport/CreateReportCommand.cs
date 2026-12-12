using MediatR;
using Vibrent.Domain.Common;
using Vibrent.Domain.Reports;

namespace Vibrent.Api.Features.Reports.CreateReport;

public sealed record CreateReportCommand(
    Guid ReporterId,
    Guid? TargetUserId,
    Guid? TargetEventId,
    ReportReason Reason,
    string? Details) : IRequest<Result<CreateReportResponse>>, ICommand;
