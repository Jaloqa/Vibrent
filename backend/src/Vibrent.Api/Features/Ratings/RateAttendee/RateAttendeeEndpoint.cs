using System.Security.Claims;
using MediatR;
using Vibrent.Api.Common;

namespace Vibrent.Api.Features.Ratings.RateAttendee;

internal static class RateAttendeeEndpoint
{
    public static RouteHandlerBuilder MapRateAttendee(this IEndpointRouteBuilder routes) => routes
        .MapPost("/{eventId:guid}/ratings", async (
            Guid eventId,
            RateAttendeeRequest request,
            ClaimsPrincipal principal,
            ISender sender,
            CancellationToken cancellationToken) =>
        {
            var command = new RateAttendeeCommand(eventId, principal.GetUserId(), request.RatedUserId, request.Score, request.Comment);
            var result = await sender.Send(command, cancellationToken);

            return result.IsSuccess
                ? Results.Created((string?)null, result.Value)
                : result.Error!.ToProblem();
        })
        .WithName("RateAttendee")
        .RequireAuthorization(AuthorizationPolicies.User)
        .Produces<RatingResponse>(StatusCodes.Status201Created)
        .ProducesValidationProblem()
        .ProducesProblem(StatusCodes.Status401Unauthorized)
        .ProducesProblem(StatusCodes.Status403Forbidden)
        .ProducesProblem(StatusCodes.Status404NotFound)
        .ProducesProblem(StatusCodes.Status409Conflict);

    public sealed record RateAttendeeRequest(Guid RatedUserId, int Score, string? Comment);
}
