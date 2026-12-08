using System.Net;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json;
using Shouldly;
using Vibrent.Api.Features.Users;
using Vibrent.Api.IntegrationTests.Features.Applications;
using Vibrent.Api.IntegrationTests.Features.Media;

namespace Vibrent.Api.IntegrationTests.Features.Users;

[Collection(ApiFixtureDefinition.Name)]
public sealed class AvatarTests(ApiFactory factory)
{
    [Fact]
    public async Task Should_StoreAvatarAndServeItPublicly_When_ImageIsPng()
    {
        using var client = await factory.SignedInClientAsync();

        using var response = await client.UploadAsync("/users/me/avatar", MediaTestData.Png);

        response.StatusCode.ShouldBe(HttpStatusCode.OK);
        var avatarUrl = (await response.Content.ReadFromJsonAsync<ProfileResponse>()).ShouldNotBeNull().AvatarUrl.ShouldNotBeNull();
        avatarUrl.ShouldMatch("^/media/avatars/[0-9a-f]{32}\\.png$");
        using var anonymous = factory.CreateClient();
        using var image = await anonymous.GetAsync(avatarUrl);
        image.StatusCode.ShouldBe(HttpStatusCode.OK);
        image.Content.Headers.ContentType.ShouldNotBeNull().MediaType.ShouldBe("image/png");
        image.Headers.GetValues("X-Content-Type-Options").ShouldBe(["nosniff"]);
        (await image.Content.ReadAsByteArrayAsync()).ShouldBe(MediaTestData.Png);
    }

    [Fact]
    public async Task Should_DeletePreviousFile_When_AvatarIsReplaced()
    {
        using var client = await factory.SignedInClientAsync();
        using var first = await client.UploadAsync("/users/me/avatar", MediaTestData.Png);
        var firstUrl = (await first.Content.ReadFromJsonAsync<ProfileResponse>()).ShouldNotBeNull().AvatarUrl.ShouldNotBeNull();

        using var second = await client.UploadAsync("/users/me/avatar", MediaTestData.Jpeg, "image/jpeg");

        (await second.Content.ReadFromJsonAsync<ProfileResponse>()).ShouldNotBeNull().AvatarUrl.ShouldEndWith(".jpg");
        using var old = await client.GetAsync(firstUrl);
        old.StatusCode.ShouldBe(HttpStatusCode.NotFound);
        (await old.ReadProblemCodeAsync()).ShouldBe("Media.NotFound");
    }

    [Fact]
    public async Task Should_ReturnUnsupportedImage_When_ContentIsNotAnImage()
    {
        using var client = await factory.SignedInClientAsync();
        var svg = Encoding.UTF8.GetBytes("<svg xmlns=\"http://www.w3.org/2000/svg\"><script>alert(1)</script></svg>");

        using var response = await client.UploadAsync("/users/me/avatar", svg, "image/png");

        response.StatusCode.ShouldBe(HttpStatusCode.BadRequest);
        (await response.ReadProblemCodeAsync()).ShouldBe("Media.UnsupportedImage");
    }

    [Fact]
    public async Task Should_ReturnValidationProblem_When_FileIsLargerThanFiveMegabytes()
    {
        using var client = await factory.SignedInClientAsync();
        var tooLarge = new byte[(5 * 1024 * 1024) + 1];
        MediaTestData.Png.CopyTo(tooLarge, 0);

        using var response = await client.UploadAsync("/users/me/avatar", tooLarge);

        response.StatusCode.ShouldBe(HttpStatusCode.BadRequest);
        (await response.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("errors").TryGetProperty("File", out _).ShouldBeTrue();
    }

    [Fact]
    public async Task Should_ClearAvatarAndDeleteFile_When_UserRemovesAvatar()
    {
        using var client = await factory.SignedInClientAsync();
        using var upload = await client.UploadAsync("/users/me/avatar", MediaTestData.Png);
        var avatarUrl = (await upload.Content.ReadFromJsonAsync<ProfileResponse>()).ShouldNotBeNull().AvatarUrl.ShouldNotBeNull();

        using var response = await client.DeleteAsync("/users/me/avatar");

        response.StatusCode.ShouldBe(HttpStatusCode.NoContent);
        (await client.GetFromJsonAsync<ProfileResponse>("/users/me")).ShouldNotBeNull().AvatarUrl.ShouldBeNull();
        using var old = await client.GetAsync(avatarUrl);
        old.StatusCode.ShouldBe(HttpStatusCode.NotFound);
    }
}
