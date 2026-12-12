using MediatR;
using Vibrent.Infrastructure.Geocoding;

namespace Vibrent.Api.Features.Geocoding.ReverseGeocode;

internal sealed class ReverseGeocodeHandler(IGeocoder geocoder) : IRequestHandler<ReverseGeocodeQuery, PlaceNameResponse>
{
    public async Task<PlaceNameResponse> Handle(ReverseGeocodeQuery query, CancellationToken cancellationToken) =>
        new(await geocoder.ReverseAsync(query.Latitude, query.Longitude, cancellationToken));
}
