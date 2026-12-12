using System.Net;
using System.Net.Http.Json;
using Shouldly;
using Vibrent.Api.Features.Geocoding.ReverseGeocode;
using Vibrent.Api.Features.Geocoding.SearchPlaces;
using Vibrent.Api.IntegrationTests.Features.Applications;

namespace Vibrent.Api.IntegrationTests.Features.Geocoding;

[Collection(ApiFixtureDefinition.Name)]
public sealed class GeocodingTests(ApiFactory factory)
{
    [Fact]
    public async Task Should_ReturnPlaceName_When_CoordinatesAreKnown()
    {
        using var client = await factory.SignedInClientAsync();

        var place = await client.GetFromJsonAsync<PlaceNameResponse>("/geocoding/reverse?lat=50.0617&lng=19.9373");

        place.ShouldNotBeNull().Name.ShouldBe("Kraków");
    }

    [Fact]
    public async Task Should_ReturnPlaces_When_Searching()
    {
        using var client = await factory.SignedInClientAsync();

        var result = await client.GetFromJsonAsync<PlaceSearchResponse>("/geocoding/search?q=B%C5%82onia&lat=50.06&lng=19.93");

        var place = result.ShouldNotBeNull().Items.ShouldHaveSingleItem();
        place.Name.ShouldBe("Błonia");
        place.Latitude.ShouldBe(50.0596);
    }

    [Fact]
    public async Task Should_ReturnValidationProblem_When_QueryIsTooShort()
    {
        using var client = await factory.SignedInClientAsync();

        using var response = await client.GetAsync(new Uri("/geocoding/search?q=ab", UriKind.Relative));

        response.StatusCode.ShouldBe(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task Should_ReturnUnauthorized_When_Anonymous()
    {
        using var client = factory.CreateClient();

        using var response = await client.GetAsync(new Uri("/geocoding/reverse?lat=50&lng=19", UriKind.Relative));

        response.StatusCode.ShouldBe(HttpStatusCode.Unauthorized);
    }
}
