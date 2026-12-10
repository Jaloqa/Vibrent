using System.Net;
using System.Net.Http.Json;
using Shouldly;
using Vibrent.Api.Features.Auth;

namespace Vibrent.Api.IntegrationTests.Features.Auth;

[Collection(ApiFixtureDefinition.Name)]
public sealed class AuthEdgeCaseTests(ApiFactory factory)
{
    [Fact]
    public async Task Should_SignIn_When_EmailDiffersInCaseAndSurroundingSpaces()
    {
        using var client = factory.CreateClient();
        var local = Guid.NewGuid().ToString("N");
        (await client.RegisterAsync($"{local}@Vibrent.Test")).EnsureSuccessStatusCode();

        using var response = await client.LoginAsync($"  {local.ToUpperInvariant()}@VIBRENT.test ", ApiClientExtensions.DefaultPassword);

        response.StatusCode.ShouldBe(HttpStatusCode.OK);
    }

    [Fact]
    public async Task Should_ReturnSameError_When_EmailIsUnknownOrPasswordIsWrong()
    {
        using var client = factory.CreateClient();
        var email = ApiClientExtensions.UniqueEmail();
        await client.RegisterAndGetTokenAsync(email);

        using var wrongPassword = await client.LoginAsync(email, "Wrong-password-1");
        using var unknownEmail = await client.LoginAsync(ApiClientExtensions.UniqueEmail(), "Wrong-password-1");

        wrongPassword.StatusCode.ShouldBe(HttpStatusCode.Unauthorized);
        unknownEmail.StatusCode.ShouldBe(HttpStatusCode.Unauthorized);
        (await wrongPassword.ReadProblemCodeAsync()).ShouldBe("Auth.InvalidCredentials");
        (await unknownEmail.ReadProblemCodeAsync()).ShouldBe("Auth.InvalidCredentials");
    }

    [Fact]
    public async Task Should_NotStorePlainPassword_When_UserRegisters()
    {
        using var client = factory.CreateClient();
        var email = ApiClientExtensions.UniqueEmail();
        await client.RegisterAndGetTokenAsync(email);

        await using var dbContext = factory.CreateDbContext();
        var hash = dbContext.Users.Single(user => user.Email == email).PasswordHash;

        hash.ShouldNotContain(ApiClientExtensions.DefaultPassword);
        Convert.FromBase64String(hash)[0].ShouldBe((byte)0x01);
    }

    [Fact]
    public async Task Should_KeepExistingToken_When_PasswordIsChanged()
    {
        using var client = factory.CreateClient();
        var oldToken = await client.RegisterAndGetTokenAsync();
        client.Authorize(oldToken);

        using var change = await client.PutAsJsonAsync(
            "/auth/change-password",
            new { currentPassword = ApiClientExtensions.DefaultPassword, newPassword = "N3w-secret-pass" });
        using var profile = await client.GetAsync("/users/me");

        change.StatusCode.ShouldBe(HttpStatusCode.NoContent);
        profile.StatusCode.ShouldBe(HttpStatusCode.OK);
    }

    [Fact]
    public async Task Should_ReturnTokenValidForConfiguredTime_When_UserRegisters()
    {
        using var client = factory.CreateClient();
        var before = DateTimeOffset.UtcNow;

        using var response = await client.RegisterAsync(ApiClientExtensions.UniqueEmail());
        var auth = (await response.Content.ReadFromJsonAsync<AuthResponse>()).ShouldNotBeNull();

        auth.ExpiresAt.ShouldBeInRange(before.AddMinutes(59), DateTimeOffset.UtcNow.AddMinutes(61));
        response.Headers.Location!.ToString().ShouldBe("/users/me");
    }
}
