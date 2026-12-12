using MediatR;
using Microsoft.EntityFrameworkCore;
using Vibrent.Api.Common;
using Vibrent.Api.Common.Pagination;
using Vibrent.Domain.Reports;
using Vibrent.Infrastructure.Persistence;

namespace Vibrent.Api.Features.Admin.ListReports;

internal sealed class ListReportsHandler(AppDbContext dbContext, TimeProvider timeProvider)
    : IRequestHandler<ListReportsQuery, PagedResponse<AdminReportResponse>>
{
    public Task<PagedResponse<AdminReportResponse>> Handle(ListReportsQuery query, CancellationToken cancellationToken)
    {
        var now = timeProvider.GetUtcNow();
        var reports = dbContext.Reports.AsNoTracking();
        if (query.Status is { } status)
        {
            reports = reports.Where(report => report.Status == status);
        }

        return (from report in reports
                join reporter in dbContext.Users on report.ReporterId equals reporter.Id
                join targetUser in dbContext.Users on report.TargetUserId equals targetUser.Id into targetUsers
                from targetUser in targetUsers.DefaultIfEmpty()
                join targetEvent in dbContext.Events on report.TargetEventId equals targetEvent.Id into targetEvents
                from targetEvent in targetEvents.DefaultIfEmpty()
                orderby report.Status == ReportStatus.Open descending, report.CreatedAt descending, report.Id descending
                select new AdminReportResponse(
                    report.Id,
                    report.Reason,
                    report.Details,
                    report.Status,
                    report.CreatedAt,
                    reporter.Id,
                    reporter.DisplayName,
                    report.TargetUserId,
                    targetUser == null ? null : targetUser.DisplayName,
                    targetUser == null ? null : targetUser.IsBlocked,
                    report.TargetEventId,
                    targetEvent == null ? null : targetEvent.Title,
                    targetEvent == null ? null : EventStateResolver.Resolve(targetEvent.Status, targetEvent.StartsAt, now),
                    dbContext.Reports.Count(other => other.Status == ReportStatus.Open
                        && other.TargetUserId == report.TargetUserId
                        && other.TargetEventId == report.TargetEventId),
                    report.ClosedAt,
                    report.Resolution))
            .ToPagedResponseAsync(query, cancellationToken);
    }
}
