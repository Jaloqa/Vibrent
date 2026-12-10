using System.Net;
using System.Net.Http.Headers;
using System.Text;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Shouldly;
using Vibrent.Api.Common.Pagination;
using Vibrent.Api.Features.Admin.ListUsers;
using Vibrent.Api.Features.Events;
using Vibrent.Api.IntegrationTests.Features.Admin;
using Vibrent.Api.IntegrationTests.Features.Applications;
using Vibrent.Api.IntegrationTests.Features.Events;
using Vibrent.Infrastructure.Authentication;

namespace Vibrent.Api.IntegrationTests.Features.Security;

[Collection(ApiFixtureDefinition.Name)]
public sealed class SecurityTests(ApiFactory factory)
{
    private const string Hex = "0123456789abcdef0123456789abcdef";

    [Fact]
    public async Task Should_ReturnUnauthorized_When_TokenHasExpired()
    {
        using var client = factory.CreateClient();
        var email = ApiClientExtensions.UniqueEmail();
        await client.RegisterAndGetTokenAsync(email);
        await using var dbContext = factory.CreateDbContext();
        var user = await dbContext.Users.SingleAsync(candidate => candidate.Email == email);
        var options = Options.Create(new JwtOptions
        {
            Issuer = "vibrent-api",
            Audience = "vibrent-web",
            SigningKey = ApiFactory.SigningKey,
            ExpiryMinutes = 60,
        });
        var expired = new JwtTokenGenerator(options, new ShiftedTimeProvider(TimeSpan.FromHours(-2))).Generate(user);

        using var response = await client.Authorize(expired.Value).GetAsync("/users/me");

        response.StatusCode.ShouldBe(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task Should_ReturnUnauthorized_When_TokenIsUnsigned()
    {
        using var client = factory.CreateClient();
        var userId = await client.Authorize(await client.RegisterAndGetTokenAsync()).GetMyIdAsync();
        var exp = DateTimeOffset.UtcNow.AddHours(1).ToUnixTimeSeconds();
        var header = Base64Url("""{"alg":"none","typ":"JWT"}""");
        var payload = Base64Url($$"""{"sub":"{{userId}}","role":"Admin","iss":"vibrent-api","aud":"vibrent-web","exp":{{exp}}}""");
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", $"{header}.{payload}.");

        using var profile = await client.GetAsync("/users/me");
        using var admin = await client.GetAsync("/admin/users");

        profile.StatusCode.ShouldBe(HttpStatusCode.Unauthorized);
        admin.StatusCode.ShouldBe(HttpStatusCode.Unauthorized);
    }

    [Theory]
    [InlineData("' OR '1'='1")]
    [InlineData("'; DROP TABLE \"Users\"; --")]
    [InlineData("_")]
    public async Task Should_NotMatchEveryUser_When_SearchContainsSqlOrPattern(string search)
    {
        using var admin = await factory.SignedInAdminAsync();

        using var response = await admin.GetAsync($"/admin/users?search={Uri.EscapeDataString(search)}");

        response.StatusCode.ShouldBe(HttpStatusCode.OK);
        (await response.ReadAsAsync<PagedResponse<AdminUserResponse>>()).TotalCount.ShouldBe(0);
        await using var dbContext = factory.CreateDbContext();
        (await dbContext.Users.CountAsync()).ShouldBeGreaterThan(0);
    }

    [Fact]
    public async Task Should_ReturnTextVerbatimAsJson_When_EventContainsHtml()
    {
        using var organizer = await factory.SignedInClientAsync();
        const string Script = "<script>alert('xss')</script>";
        var created = await organizer.CreateEventAsync(EventsTestData.ValidRequest(title: Script));

        using var response = await organizer.GetAsync($"/events/{created.Id}");

        response.Content.Headers.ContentType!.MediaType.ShouldBe("application/json");
        (await response.ReadAsAsync<EventResponse>()).Title.ShouldBe(Script);
    }

    [Fact(Skip = "Known defect: enum query parameters are bound with Enum.TryParse, which accepts numeric values. Remove this Skip once only names are accepted.")]
    public async Task Should_RejectIntegerEnum_When_StatusFilterIsNumeric()
    {
        using var participant = await factory.SignedInClientAsync();

        using var response = await participant.GetAsync("/applications/mine?status=1");

        response.StatusCode.ShouldBe(HttpStatusCode.BadRequest);
    }

    [Theory]
    [InlineData("/media/..%2F..%2Fappsettings.json")]
    [InlineData("/media/avatars/..%2F..%2Fetc%2Fpasswd")]
    public async Task Should_NeverServeOrCrash_When_MediaKeyIsManipulated(string path)
    {
        using var client = factory.CreateClient();

        using var response = await client.GetAsync(new Uri(path, UriKind.Relative));

        response.StatusCode.ShouldBeOneOf(HttpStatusCode.BadRequest, HttpStatusCode.NotFound);
    }

    [Fact(Skip = "Known defect: the key passes validation and S3FileStorage only maps 404, so the S3 400 error surfaces as 500. Remove this Skip after the fix.")]
    public async Task Should_NotCrash_When_MediaKeyEndsWithNewLine()
    {
        using var client = factory.CreateClient();

        using var response = await client.GetAsync(new Uri("/media/avatars/" + Hex + ".png%0A", UriKind.Relative));

        response.StatusCode.ShouldBeOneOf(HttpStatusCode.BadRequest, HttpStatusCode.NotFound);
    }

    private static string Base64Url(string json) => Convert.ToBase64String(Encoding.UTF8.GetBytes(json))
        .TrimEnd('=')
        .Replace('+', '-')
        .Replace('/', '_');

    private sealed class ShiftedTimeProvider(TimeSpan shift) : TimeProvider
    {
        public override DateTimeOffset GetUtcNow() => base.GetUtcNow().Add(shift);
    }
}
