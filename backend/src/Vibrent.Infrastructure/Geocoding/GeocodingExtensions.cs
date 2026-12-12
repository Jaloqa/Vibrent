using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;

namespace Vibrent.Infrastructure.Geocoding;

internal static class GeocodingExtensions
{
    public static IServiceCollection AddGeocoding(this IServiceCollection services)
    {
        services.AddOptions<GeocodingOptions>()
            .BindConfiguration(GeocodingOptions.SectionName)
            .ValidateDataAnnotations()
            .ValidateOnStart();
        services.AddMemoryCache();
        services.AddHttpClient<IGeocoder, NominatimGeocoder>((serviceProvider, client) =>
        {
            var geocoding = serviceProvider.GetRequiredService<IOptions<GeocodingOptions>>().Value;
            client.BaseAddress = new Uri(geocoding.BaseUrl.EndsWith('/') ? geocoding.BaseUrl : geocoding.BaseUrl + "/");
            client.DefaultRequestHeaders.UserAgent.ParseAdd(geocoding.UserAgent);
            client.Timeout = TimeSpan.FromSeconds(6);
        });

        return services;
    }
}
