using System.Net;
using System.Text;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Options;
using Shouldly;
using Vibrent.Infrastructure.Geocoding;

namespace Vibrent.Api.UnitTests.Infrastructure;

public sealed class NominatimGeocoderTests
{
    [Fact]
    public async Task Should_PreferCityName_When_Reversing()
    {
        var handler = new StubHandler("""{"lat":"50.06","lon":"19.93","address":{"road":"Floriańska","city":"Kraków","municipality":"Gmina Kraków"}}""");
        var geocoder = Create(handler);

        (await geocoder.ReverseAsync(50.0617, 19.9373, CancellationToken.None)).ShouldBe("Kraków");
        (await geocoder.ReverseAsync(50.0617, 19.9373, CancellationToken.None)).ShouldBe("Kraków");

        handler.Calls.ShouldBe(1);
        handler.LastUri.ShouldNotBeNull().Query.ShouldContain("accept-language=pl");
    }

    [Fact]
    public async Task Should_FallBackToVillage_When_PlaceIsNotInACity()
    {
        var geocoder = Create(new StubHandler("""{"address":{"village":"Zabierzów"}}"""));

        (await geocoder.ReverseAsync(50.11, 19.8, CancellationToken.None)).ShouldBe("Zabierzów");
    }

    [Fact]
    public async Task Should_MapSearchResults_When_NominatimAnswers()
    {
        var handler = new StubHandler("""
            [{"lat":"50.0596","lon":"19.9150","name":"Błonia","display_name":"Błonia, Aleja 3 Maja, Kraków, Polska","address":{"road":"Aleja 3 Maja","city":"Kraków"}},
             {"lat":"x","lon":"19","name":"Broken"}]
            """);
        var geocoder = Create(handler);

        var places = await geocoder.SearchAsync("Błonia", 50.06, 19.93, CancellationToken.None);

        var place = places.ShouldHaveSingleItem();
        place.Name.ShouldBe("Błonia");
        place.Address.ShouldBe("Aleja 3 Maja, Kraków");
        place.Longitude.ShouldBe(19.915);
        handler.LastUri.ShouldNotBeNull().Query.ShouldContain("viewbox=");
    }

    [Fact]
    public async Task Should_ReturnNothing_When_NominatimFails()
    {
        var geocoder = Create(new StubHandler("oops", HttpStatusCode.ServiceUnavailable));

        (await geocoder.ReverseAsync(1, 1, CancellationToken.None)).ShouldBeNull();
        (await geocoder.SearchAsync("Rynek", null, null, CancellationToken.None)).ShouldBeEmpty();
    }

    private static NominatimGeocoder Create(StubHandler handler) => new(
        new HttpClient(handler) { BaseAddress = new Uri("https://nominatim.test/") },
        new MemoryCache(new MemoryCacheOptions()),
        Options.Create(new GeocodingOptions { MinimumIntervalMilliseconds = 0 }),
        TimeProvider.System);

    private sealed class StubHandler(string body, HttpStatusCode status = HttpStatusCode.OK) : HttpMessageHandler
    {
        public int Calls { get; private set; }

        public Uri? LastUri { get; private set; }

        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
        {
            Calls++;
            LastUri = request.RequestUri;
            return Task.FromResult(new HttpResponseMessage(status) { Content = new StringContent(body, Encoding.UTF8, "application/json") });
        }
    }
}
