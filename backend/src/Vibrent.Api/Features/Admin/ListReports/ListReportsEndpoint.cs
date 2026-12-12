using MediatR;
using Vibrent.Api.Common;
using Vibrent.Api.Common.Pagination;
using Vibrent.Domain.Reports;

namespace Vibrent.Api.Features.Admin.ListReports;

internal static class ListReportsEndpoint
{
    public static RouteHandlerBuilder MapListReports(this IEndpointRouteBuilder routes) => routes
        .MapGet("/reports", async (
            ISender sender,
            CancellationToken cancellationToken,
            EnumName<ReportStatus>? status,
            int page = PaginationExtensions.DefaultPage,
            int pageSize = PaginationExtensions.DefaultPageSize) =>
            Results.Ok(await sender.Send(new ListReportsQuery(status?.Value, page, pageSize), cancellationToken)))
        .WithName("ListReports")
        .RequireAuthorization(AuthorizationPolicies.Admin)
        .Produces<PagedResponse<AdminReportResponse>>()
        .ProducesValidationProblem()
        .ProducesProblem(StatusCodes.Status401Unauthorized)
        .ProducesProblem(StatusCodes.Status403Forbidden);
}
