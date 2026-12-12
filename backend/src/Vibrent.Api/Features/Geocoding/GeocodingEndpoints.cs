using Vibrent.Api.Features.Geocoding.ReverseGeocode;
using Vibrent.Api.Features.Geocoding.SearchPlaces;

namespace Vibrent.Api.Features.Geocoding;

internal static class GeocodingEndpoints
{
    public static IEndpointRouteBuilder MapGeocodingEndpoints(this IEndpointRouteBuilder routes)
    {
        var group = routes.MapGroup("/geocoding").WithTags("Geocoding");
        group.MapReverseGeocode();
        group.MapSearchPlaces();

        return routes;
    }
}
