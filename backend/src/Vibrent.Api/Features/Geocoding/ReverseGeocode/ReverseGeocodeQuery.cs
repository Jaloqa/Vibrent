using MediatR;

namespace Vibrent.Api.Features.Geocoding.ReverseGeocode;

public sealed record ReverseGeocodeQuery(double Latitude, double Longitude) : IRequest<PlaceNameResponse>;

public sealed record PlaceNameResponse(string? Name);
