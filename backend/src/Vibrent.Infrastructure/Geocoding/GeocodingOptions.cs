using System.ComponentModel.DataAnnotations;

namespace Vibrent.Infrastructure.Geocoding;

public sealed class GeocodingOptions
{
    public const string SectionName = "Geocoding";

    [Required]
    [Url]
    public string BaseUrl { get; init; } = "https://nominatim.openstreetmap.org/";

    [Required]
    public string UserAgent { get; init; } = "Vibrent/1.0";

    public string? ContactEmail { get; init; }

    [Range(0, 10_000)]
    public int MinimumIntervalMilliseconds { get; init; } = 1100;
}
