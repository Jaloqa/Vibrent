using MediatR;
using Vibrent.Infrastructure.Geocoding;

namespace Vibrent.Api.Features.Geocoding.SearchPlaces;

internal sealed class SearchPlacesHandler(IGeocoder geocoder) : IRequestHandler<SearchPlacesQuery, PlaceSearchResponse>
{
    public async Task<PlaceSearchResponse> Handle(SearchPlacesQuery query, CancellationToken cancellationToken) =>
        new(await geocoder.SearchAsync(query.Query.Trim(), query.Latitude, query.Longitude, cancellationToken));
}
