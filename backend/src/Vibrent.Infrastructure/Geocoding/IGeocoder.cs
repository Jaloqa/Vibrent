namespace Vibrent.Infrastructure.Geocoding;

public interface IGeocoder
{
    Task<string?> ReverseAsync(double latitude, double longitude, CancellationToken cancellationToken);

    Task<IReadOnlyList<GeocodedPlace>> SearchAsync(string query, double? nearLatitude, double? nearLongitude, CancellationToken cancellationToken);
}

public sealed record GeocodedPlace(string Name, string Address, double Latitude, double Longitude);
