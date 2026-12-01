using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Shouldly;
using Vibrent.Api.IntegrationTests.Features;

namespace Vibrent.Api.IntegrationTests;

[Collection(ApiFixtureDefinition.Name)]
public sealed class CorrelationIdTests(ApiFactory factory)
{
    private const string Header = "X-Correlation-Id";

    [Fact]
    public async Task Should_GenerateCorrelationId_When_RequestHasNone()
    {
        using var client = factory.CreateClient();

        using var response = await client.GetAsync("/health");

        CorrelationIdOf(response).ShouldMatch("^[0-9a-f]{32}$");
    }

    [Fact]
    public async Task Should_EchoCorrelationId_When_ClientSendsSafeValue()
    {
        using var client = factory.CreateClient();
        using var request = new HttpRequestMessage(HttpMethod.Get, "/health");
        request.Headers.Add(Header, "frontend:feed.42");

        using var response = await client.SendAsync(request);

        CorrelationIdOf(response).ShouldBe("frontend:feed.42");
    }

    [Fact]
    public async Task Should_ReplaceCorrelationId_When_ClientSendsUnsafeValue()
    {
        using var client = factory.CreateClient();
        using var request = new HttpRequestMessage(HttpMethod.Get, "/health");
        request.Headers.TryAddWithoutValidation(Header, new string('x', 65));

        using var response = await client.SendAsync(request);

        CorrelationIdOf(response).ShouldMatch("^[0-9a-f]{32}$");
    }

    [Fact]
    public async Task Should_RepeatCorrelationIdInProblem_When_BusinessRuleFails()
    {
        using var client = factory.CreateClient();
        client.Authorize(await client.RegisterAndGetTokenAsync());

        using var response = await client.GetAsync($"/events/{Guid.CreateVersion7()}");

        response.StatusCode.ShouldBe(HttpStatusCode.NotFound);
        (await CorrelationIdInBodyAsync(response)).ShouldBe(CorrelationIdOf(response));
    }

    [Fact]
    public async Task Should_KeepCorrelationId_When_ExceptionHandlerWritesValidationProblem()
    {
        using var client = factory.CreateClient();

        using var response = await client.PostAsJsonAsync("/auth/register", new { email = "not-an-email", password = "x", displayName = "" });

        response.StatusCode.ShouldBe(HttpStatusCode.BadRequest);
        (await CorrelationIdInBodyAsync(response)).ShouldBe(CorrelationIdOf(response));
    }

    [Fact]
    public async Task Should_ReturnCorrelationId_When_RequestIsUnauthorized()
    {
        using var client = factory.CreateClient();

        using var response = await client.GetAsync("/users/me");

        response.StatusCode.ShouldBe(HttpStatusCode.Unauthorized);
        CorrelationIdOf(response).ShouldNotBeNullOrEmpty();
    }

    private static string CorrelationIdOf(HttpResponseMessage response) =>
        response.Headers.GetValues(Header).ShouldHaveSingleItem();

    private static async Task<string?> CorrelationIdInBodyAsync(HttpResponseMessage response) =>
        (await response.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("correlationId").GetString();
}
