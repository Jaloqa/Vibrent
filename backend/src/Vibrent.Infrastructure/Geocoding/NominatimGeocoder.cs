using System.Globalization;
using System.Net.Http.Json;
using System.Text.Json.Serialization;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Options;

namespace Vibrent.Infrastructure.Geocoding;

internal sealed class NominatimGeocoder(HttpClient httpClient, IMemoryCache cache, IOptions<GeocodingOptions> options, TimeProvider timeProvider)
    : IGeocoder
{
    private const int SearchLimit = 6;

    private static readonly TimeSpan CacheDuration = TimeSpan.FromDays(1);

    private static readonly TimeSpan QueueTimeout = TimeSpan.FromSeconds(5);

    // Nominatim's usage policy allows at most one request per second from the whole application.
    private static readonly SemaphoreSlim Gate = new(1, 1);

    private static DateTimeOffset _lastRequestAt = DateTimeOffset.MinValue;

    public async Task<string?> ReverseAsync(double latitude, double longitude, CancellationToken cancellationToken)
    {
        var key = string.Create(CultureInfo.InvariantCulture, $"reverse:{latitude:F3}:{longitude:F3}");
        if (cache.TryGetValue(key, out string? cached))
        {
            return cached;
        }

        var query = string.Create(
            CultureInfo.InvariantCulture,
            $"reverse?format=jsonv2&zoom=14&accept-language=pl&lat={latitude:F6}&lon={longitude:F6}");
        var result = await GetAsync<NominatimPlace>(query, cancellationToken);
        if (result is null)
        {
            return null;
        }

        var name = PlaceName(result.Address);
        cache.Set(key, name, CacheDuration);
        return name;
    }

    public async Task<IReadOnlyList<GeocodedPlace>> SearchAsync(
        string query,
        double? nearLatitude,
        double? nearLongitude,
        CancellationToken cancellationToken)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(query);
        var normalized = query.Trim();
        var key = string.Create(CultureInfo.InvariantCulture, $"search:{normalized.ToUpperInvariant()}:{nearLatitude:F1}:{nearLongitude:F1}");
        if (cache.TryGetValue(key, out IReadOnlyList<GeocodedPlace>? cached) && cached is not null)
        {
            return cached;
        }

        var url = string.Create(
            CultureInfo.InvariantCulture,
            $"search?format=jsonv2&addressdetails=1&accept-language=pl&limit={SearchLimit}&q={Uri.EscapeDataString(normalized)}");
        if (nearLatitude is { } lat && nearLongitude is { } lng)
        {
            url += string.Create(CultureInfo.InvariantCulture, $"&viewbox={lng - 0.4:F4},{lat + 0.25:F4},{lng + 0.4:F4},{lat - 0.25:F4}");
        }

        var results = await GetAsync<List<NominatimPlace>>(url, cancellationToken);
        if (results is null)
        {
            return [];
        }

        IReadOnlyList<GeocodedPlace> places = results
            .Select(ToPlace)
            .OfType<GeocodedPlace>()
            .ToList();
        cache.Set(key, places, CacheDuration);
        return places;
    }

    internal static string? PlaceName(NominatimAddress? address) =>
        new[] { address?.City, address?.Town, address?.Village, address?.Hamlet, address?.Municipality }
            .FirstOrDefault(name => !string.IsNullOrWhiteSpace(name))
            ?.Trim();

    internal static GeocodedPlace? ToPlace(NominatimPlace place)
    {
        if (!double.TryParse(place.Latitude, NumberStyles.Float, CultureInfo.InvariantCulture, out var latitude)
            || !double.TryParse(place.Longitude, NumberStyles.Float, CultureInfo.InvariantCulture, out var longitude))
        {
            return null;
        }

        var street = string.Join(' ', new[] { place.Address?.Road, place.Address?.HouseNumber }.Where(part => !string.IsNullOrWhiteSpace(part)));
        var locality = PlaceName(place.Address);
        var address = string.Join(", ", new[] { street, locality }.Where(part => !string.IsNullOrWhiteSpace(part)));
        var displayParts = (place.DisplayName ?? string.Empty).Split(',', StringSplitOptions.TrimEntries | StringSplitOptions.RemoveEmptyEntries);
        var name = !string.IsNullOrWhiteSpace(place.Name) ? place.Name.Trim() : displayParts.FirstOrDefault() ?? address;
        if (string.IsNullOrWhiteSpace(address))
        {
            address = string.Join(", ", displayParts.Skip(1).Take(2));
        }

        return string.IsNullOrWhiteSpace(name) ? null : new GeocodedPlace(name, address, latitude, longitude);
    }

    private async Task<T?> GetAsync<T>(string relativeUrl, CancellationToken cancellationToken)
        where T : class
    {
        if (!await Gate.WaitAsync(QueueTimeout, cancellationToken))
        {
            return null;
        }

        try
        {
            var wait = _lastRequestAt.AddMilliseconds(options.Value.MinimumIntervalMilliseconds) - timeProvider.GetUtcNow();
            if (wait > TimeSpan.Zero)
            {
                await Task.Delay(wait, timeProvider, cancellationToken);
            }

            _lastRequestAt = timeProvider.GetUtcNow();
            var email = options.Value.ContactEmail is { Length: > 0 } contact ? $"&email={Uri.EscapeDataString(contact)}" : string.Empty;
            using var response = await httpClient.GetAsync(new Uri(relativeUrl + email, UriKind.Relative), cancellationToken);
            if (!response.IsSuccessStatusCode)
            {
                return null;
            }

            return await response.Content.ReadFromJsonAsync<T>(cancellationToken);
        }
        catch (Exception exception) when (exception is HttpRequestException or TaskCanceledException { CancellationToken.IsCancellationRequested: false } or System.Text.Json.JsonException)
        {
            return null;
        }
        finally
        {
            Gate.Release();
        }
    }
}

internal sealed record NominatimPlace(
    [property: JsonPropertyName("lat")] string? Latitude,
    [property: JsonPropertyName("lon")] string? Longitude,
    [property: JsonPropertyName("name")] string? Name,
    [property: JsonPropertyName("display_name")] string? DisplayName,
    [property: JsonPropertyName("address")] NominatimAddress? Address);

internal sealed record NominatimAddress(
    [property: JsonPropertyName("road")] string? Road,
    [property: JsonPropertyName("house_number")] string? HouseNumber,
    [property: JsonPropertyName("city")] string? City,
    [property: JsonPropertyName("town")] string? Town,
    [property: JsonPropertyName("village")] string? Village,
    [property: JsonPropertyName("hamlet")] string? Hamlet,
    [property: JsonPropertyName("municipality")] string? Municipality);
