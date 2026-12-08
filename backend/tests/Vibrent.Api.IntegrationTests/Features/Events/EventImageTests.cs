using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Shouldly;
using Vibrent.Api.Features.Events;
using Vibrent.Api.IntegrationTests.Features.Applications;
using Vibrent.Api.IntegrationTests.Features.Media;

namespace Vibrent.Api.IntegrationTests.Features.Events;

[Collection(ApiFixtureDefinition.Name)]
public sealed class EventImageTests(ApiFactory factory)
{
    [Fact]
    public async Task Should_StoreImage_When_OrganizerUploadsJpeg()
    {
        using var organizer = await factory.SignedInClientAsync();
        var created = await organizer.CreateEventAsync();

        using var response = await organizer.UploadAsync($"/events/{created.Id}/image", MediaTestData.Jpeg, "image/jpeg");

        response.StatusCode.ShouldBe(HttpStatusCode.OK);
        var imageUrl = (await response.ReadAsAsync<EventResponse>()).ImageUrl.ShouldNotBeNull();
        imageUrl.ShouldMatch("^/media/events/[0-9a-f]{32}\\.jpg$");
        using var image = await factory.CreateClient().GetAsync(imageUrl);
        (await image.Content.ReadAsByteArrayAsync()).ShouldBe(MediaTestData.Jpeg);
    }

    [Fact]
    public async Task Should_ReturnFileValidationProblem_When_ImageIsLargerThanFiveMegabytes()
    {
        using var organizer = await factory.SignedInClientAsync();
        var created = await organizer.CreateEventAsync();
        var tooLarge = new byte[(5 * 1024 * 1024) + 1];
        MediaTestData.Jpeg.CopyTo(tooLarge, 0);

        using var response = await organizer.UploadAsync($"/events/{created.Id}/image", tooLarge, "image/jpeg");

        response.StatusCode.ShouldBe(HttpStatusCode.BadRequest);
        (await response.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("errors").TryGetProperty("File", out _).ShouldBeTrue();
    }

    [Fact]
    public async Task Should_ReturnForbidden_When_UserIsNotOrganizer()
    {
        using var organizer = await factory.SignedInClientAsync();
        var created = await organizer.CreateEventAsync();
        using var stranger = await factory.SignedInClientAsync();

        using var response = await stranger.UploadAsync($"/events/{created.Id}/image", MediaTestData.Png);

        response.StatusCode.ShouldBe(HttpStatusCode.Forbidden);
        (await response.ReadProblemCodeAsync()).ShouldBe("Event.NotOrganizer");
    }

    [Fact]
    public async Task Should_ReturnConflict_When_EventIsCancelled()
    {
        using var organizer = await factory.SignedInClientAsync();
        var created = await organizer.CreateEventAsync();
        (await organizer.PostAsync($"/events/{created.Id}/cancel", content: null)).EnsureSuccessStatusCode();

        using var response = await organizer.UploadAsync($"/events/{created.Id}/image", MediaTestData.Png);

        response.StatusCode.ShouldBe(HttpStatusCode.Conflict);
        (await response.ReadProblemCodeAsync()).ShouldBe("Event.Cancelled");
    }

    [Fact]
    public async Task Should_ClearImageAndDeleteFile_When_OrganizerRemovesImage()
    {
        using var organizer = await factory.SignedInClientAsync();
        var created = await organizer.CreateEventAsync();
        using var upload = await organizer.UploadAsync($"/events/{created.Id}/image", MediaTestData.Png);
        var imageUrl = (await upload.ReadAsAsync<EventResponse>()).ImageUrl.ShouldNotBeNull();

        using var response = await organizer.DeleteAsync($"/events/{created.Id}/image");

        response.StatusCode.ShouldBe(HttpStatusCode.NoContent);
        using var details = await organizer.GetAsync($"/events/{created.Id}");
        (await details.ReadAsAsync<EventResponse>()).ImageUrl.ShouldBeNull();
        using var old = await organizer.GetAsync(imageUrl);
        old.StatusCode.ShouldBe(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Should_DeleteImageFile_When_EventIsDeleted()
    {
        using var organizer = await factory.SignedInClientAsync();
        var created = await organizer.CreateEventAsync();
        using var upload = await organizer.UploadAsync($"/events/{created.Id}/image", MediaTestData.Png);
        var imageUrl = (await upload.ReadAsAsync<EventResponse>()).ImageUrl.ShouldNotBeNull();

        (await organizer.DeleteAsync($"/events/{created.Id}")).EnsureSuccessStatusCode();

        using var old = await organizer.GetAsync(imageUrl);
        old.StatusCode.ShouldBe(HttpStatusCode.NotFound);
    }
}
