using Vibrent.Api.Features.Reports.CreateReport;

namespace Vibrent.Api.Features.Reports;

internal static class ReportsEndpoints
{
    public static IEndpointRouteBuilder MapReportsEndpoints(this IEndpointRouteBuilder routes)
    {
        var group = routes.MapGroup("/reports").WithTags("Reports");

        group.MapCreateReport();

        return routes;
    }
}
