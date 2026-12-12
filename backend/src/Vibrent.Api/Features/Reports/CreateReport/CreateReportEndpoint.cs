using System.Security.Claims;
using MediatR;
using Vibrent.Api.Common;
using Vibrent.Domain.Reports;

namespace Vibrent.Api.Features.Reports.CreateReport;

internal static class CreateReportEndpoint
{
    public static RouteHandlerBuilder MapCreateReport(this IEndpointRouteBuilder routes) => routes
        .MapPost("/", async (
            CreateReportRequest request,
            ClaimsPrincipal principal,
            ISender sender,
            CancellationToken cancellationToken) =>
        {
            var command = new CreateReportCommand(
                principal.GetUserId(),
                request.TargetUserId,
                request.TargetEventId,
                request.Reason,
                request.Details);
            var result = await sender.Send(command, cancellationToken);

            return result.IsSuccess
                ? Results.Created((string?)null, result.Value)
                : result.Error!.ToProblem();
        })
        .WithName("CreateReport")
        .RequireAuthorization(AuthorizationPolicies.User)
        .Produces<CreateReportResponse>(StatusCodes.Status201Created)
        .ProducesValidationProblem()
        .ProducesProblem(StatusCodes.Status401Unauthorized)
        .ProducesProblem(StatusCodes.Status404NotFound)
        .ProducesProblem(StatusCodes.Status409Conflict);

    public sealed record CreateReportRequest(Guid? TargetUserId, Guid? TargetEventId, ReportReason Reason, string? Details);
}
