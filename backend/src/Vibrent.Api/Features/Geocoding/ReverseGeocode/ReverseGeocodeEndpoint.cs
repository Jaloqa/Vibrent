using MediatR;
using Vibrent.Api.Common;

namespace Vibrent.Api.Features.Geocoding.ReverseGeocode;

internal static class ReverseGeocodeEndpoint
{
    public static RouteHandlerBuilder MapReverseGeocode(this IEndpointRouteBuilder routes) => routes
        .MapGet("/reverse", async (double lat, double lng, ISender sender, CancellationToken cancellationToken) =>
            Results.Ok(await sender.Send(new ReverseGeocodeQuery(lat, lng), cancellationToken)))
        .WithName("ReverseGeocode")
        .RequireAuthorization(AuthorizationPolicies.User)
        .Produces<PlaceNameResponse>()
        .ProducesValidationProblem()
        .ProducesProblem(StatusCodes.Status401Unauthorized);
}
