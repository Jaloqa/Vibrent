using System.Net;
using Shouldly;

namespace Vibrent.Api.IntegrationTests.Features.Media;

[Collection(ApiFixtureDefinition.Name)]
public sealed class GetMediaTests(ApiFactory factory)
{
    [Theory]
    [InlineData("/media/avatars/not-a-key.png")]
    [InlineData("/media/secrets/0123456789abcdef0123456789abcdef.png")]
    public async Task Should_ReturnValidationProblem_When_KeyIsInvalid(string url)
    {
        using var client = factory.CreateClient();

        using var response = await client.GetAsync(url);

        response.StatusCode.ShouldBe(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task Should_ReturnNotFound_When_FileDoesNotExist()
    {
        using var client = factory.CreateClient();

        using var response = await client.GetAsync($"/media/events/{Guid.CreateVersion7():N}.png");

        response.StatusCode.ShouldBe(HttpStatusCode.NotFound);
        (await response.ReadProblemCodeAsync()).ShouldBe("Media.NotFound");
    }
}
