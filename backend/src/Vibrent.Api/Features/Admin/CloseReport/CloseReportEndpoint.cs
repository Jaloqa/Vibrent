using System.Security.Claims;
using MediatR;
using Vibrent.Api.Common;
using Vibrent.Domain.Reports;

namespace Vibrent.Api.Features.Admin.CloseReport;

internal static class CloseReportEndpoint
{
    public static RouteHandlerBuilder MapCloseReport(this IEndpointRouteBuilder routes) => routes
        .MapPost("/reports/{reportId:guid}/close", async (
            Guid reportId,
            CloseReportRequest request,
            ClaimsPrincipal principal,
            ISender sender,
            CancellationToken cancellationToken) =>
        {
            var command = new CloseReportCommand(reportId, principal.GetUserId(), request.Status, request.Resolution);
            var result = await sender.Send(command, cancellationToken);

            return result.IsSuccess
                ? Results.NoContent()
                : result.Error!.ToProblem();
        })
        .WithName("CloseReport")
        .RequireAuthorization(AuthorizationPolicies.Admin)
        .Produces(StatusCodes.Status204NoContent)
        .ProducesValidationProblem()
        .ProducesProblem(StatusCodes.Status401Unauthorized)
        .ProducesProblem(StatusCodes.Status403Forbidden)
        .ProducesProblem(StatusCodes.Status404NotFound)
        .ProducesProblem(StatusCodes.Status409Conflict);

    public sealed record CloseReportRequest(ReportStatus Status, string? Resolution);
}
