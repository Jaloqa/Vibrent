using MediatR;
using Vibrent.Api.Common;

namespace Vibrent.Api.Features.Geocoding.SearchPlaces;

internal static class SearchPlacesEndpoint
{
    public static RouteHandlerBuilder MapSearchPlaces(this IEndpointRouteBuilder routes) => routes
        .MapGet("/search", async (string q, double? lat, double? lng, ISender sender, CancellationToken cancellationToken) =>
            Results.Ok(await sender.Send(new SearchPlacesQuery(q, lat, lng), cancellationToken)))
        .WithName("SearchPlaces")
        .RequireAuthorization(AuthorizationPolicies.User)
        .Produces<PlaceSearchResponse>()
        .ProducesValidationProblem()
        .ProducesProblem(StatusCodes.Status401Unauthorized);
}
