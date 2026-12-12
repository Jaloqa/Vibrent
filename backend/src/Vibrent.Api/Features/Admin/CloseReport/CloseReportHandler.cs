using MediatR;
using Microsoft.EntityFrameworkCore;
using Vibrent.Domain.Common;
using Vibrent.Domain.Reports;
using Vibrent.Infrastructure.Persistence;

namespace Vibrent.Api.Features.Admin.CloseReport;

internal sealed class CloseReportHandler(AppDbContext dbContext, TimeProvider timeProvider) : IRequestHandler<CloseReportCommand, Result>
{
    public async Task<Result> Handle(CloseReportCommand command, CancellationToken cancellationToken)
    {
        var report = await dbContext.Reports.SingleOrDefaultAsync(candidate => candidate.Id == command.ReportId, cancellationToken);
        if (report is null)
        {
            return ReportErrors.NotFound;
        }

        var resolution = string.IsNullOrWhiteSpace(command.Resolution) ? null : command.Resolution.Trim();
        var now = timeProvider.GetUtcNow();
        var result = command.Status == ReportStatus.Resolved
            ? report.Resolve(command.AdminId, resolution, now)
            : report.Dismiss(command.AdminId, resolution, now);
        if (result.IsFailure)
        {
            return result;
        }

        await dbContext.SaveChangesAsync(cancellationToken);

        return Result.Success();
    }
}
