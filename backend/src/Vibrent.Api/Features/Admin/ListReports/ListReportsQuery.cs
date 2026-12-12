using MediatR;
using Vibrent.Api.Common.Pagination;
using Vibrent.Domain.Reports;

namespace Vibrent.Api.Features.Admin.ListReports;

public sealed record ListReportsQuery(ReportStatus? Status, int Page, int PageSize)
    : IRequest<PagedResponse<AdminReportResponse>>, IPagedQuery;
