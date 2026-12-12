using MediatR;
using Vibrent.Infrastructure.Geocoding;

namespace Vibrent.Api.Features.Geocoding.SearchPlaces;

public sealed record SearchPlacesQuery(string Query, double? Latitude, double? Longitude) : IRequest<PlaceSearchResponse>
{
    public const int MinLength = 3;

    public const int MaxLength = 200;
}

public sealed record PlaceSearchResponse(IReadOnlyList<GeocodedPlace> Items);
