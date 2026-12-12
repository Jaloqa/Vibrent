using MediatR;
using Vibrent.Domain.Common;
using Vibrent.Domain.Reports;

namespace Vibrent.Api.Features.Admin.CloseReport;

public sealed record CloseReportCommand(Guid ReportId, Guid AdminId, ReportStatus Status, string? Resolution)
    : IRequest<Result>, ICommand;
