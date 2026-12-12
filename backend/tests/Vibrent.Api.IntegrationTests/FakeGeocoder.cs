using Vibrent.Infrastructure.Geocoding;

namespace Vibrent.Api.IntegrationTests;

public sealed class FakeGeocoder : IGeocoder
{
    public Task<string?> ReverseAsync(double latitude, double longitude, CancellationToken cancellationToken) =>
        Task.FromResult<string?>(latitude is > 49.9 and < 50.2 && longitude is > 19.7 and < 20.2 ? "Kraków" : null);

    public Task<IReadOnlyList<GeocodedPlace>> SearchAsync(
        string query,
        double? nearLatitude,
        double? nearLongitude,
        CancellationToken cancellationToken) =>
        Task.FromResult<IReadOnlyList<GeocodedPlace>>(
            query.Contains("błonia", StringComparison.OrdinalIgnoreCase)
                ? [new GeocodedPlace("Błonia", "Aleja 3 Maja, Kraków", 50.0596, 19.9150)]
                : []);
}
