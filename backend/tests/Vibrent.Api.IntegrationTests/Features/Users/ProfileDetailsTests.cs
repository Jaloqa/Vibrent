using System.Net;
using System.Net.Http.Json;
using Shouldly;
using Vibrent.Api.Features.Users;
using Vibrent.Api.Features.Users.GetUserProfile;

namespace Vibrent.Api.IntegrationTests.Features.Users;

[Collection(ApiFixtureDefinition.Name)]
public sealed class ProfileDetailsTests(ApiFactory factory)
{
    private static readonly Guid BoardGames = Guid.Parse("019a9c40-0000-7000-8000-000000000003");
    private static readonly string[] CalmStyle = ["Spokojny"];
    private static readonly string[] DuplicatedInterests = ["Kino", "Muzyka", "kino"];
    private static readonly string[] Chess = ["Szachy"];
    private static readonly string[] Cinema = ["Kino"];
    private static readonly string[] Sport = ["Sport"];

    [Fact]
    public async Task Should_SaveProfileDetails_When_TheyAreValid()
    {
        using var client = factory.CreateClient();
        client.Authorize(await client.RegisterAndGetTokenAsync());

        using var response = await client.PutAsJsonAsync("/users/me", new
        {
            displayName = "Ola",
            bio = "Bio",
            city = "Opole",
            birthDate = "1999-04-02",
            showAge = false,
            styles = CalmStyle,
            interests = DuplicatedInterests,
            hobbies = Chess,
            favoriteCategoryIds = (Guid[])[BoardGames],
        });

        response.StatusCode.ShouldBe(HttpStatusCode.OK);
        var profile = (await client.GetFromJsonAsync<ProfileResponse>("/users/me")).ShouldNotBeNull();
        profile.BirthDate.ShouldBe(new DateOnly(1999, 4, 2));
        profile.ShowAge.ShouldBeFalse();
        profile.Styles.ShouldBe(["Spokojny"]);
        profile.Interests.ShouldBe(["Kino", "Muzyka"]);
        profile.Hobbies.ShouldBe(["Szachy"]);
        profile.FavoriteCategoryIds.ShouldBe([BoardGames]);
    }

    [Fact]
    public async Task Should_KeepDetails_When_RequestLeavesThemOut()
    {
        using var client = factory.CreateClient();
        client.Authorize(await client.RegisterAndGetTokenAsync());
        (await client.PutAsJsonAsync("/users/me", new { displayName = "Ola", bio = (string?)null, city = (string?)null, interests = Cinema }))
            .EnsureSuccessStatusCode();

        using var response = await client.PutAsJsonAsync("/users/me", new { displayName = "Ola K", bio = (string?)null, city = (string?)null });

        var profile = await response.ReadAsAsync<ProfileResponse>();
        profile.DisplayName.ShouldBe("Ola K");
        profile.Interests.ShouldBe(["Kino"]);
    }

    [Fact]
    public async Task Should_ReturnValidationProblem_When_UserIsUnderage()
    {
        using var client = factory.CreateClient();
        client.Authorize(await client.RegisterAndGetTokenAsync());
        var birthDate = DateOnly.FromDateTime(DateTime.UtcNow).AddYears(-17);

        using var response = await client.PutAsJsonAsync("/users/me", new { displayName = "Ola", bio = (string?)null, city = (string?)null, birthDate });

        response.StatusCode.ShouldBe(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task Should_ReturnCategoryNotFound_When_FavoriteCategoryIsUnknown()
    {
        using var client = factory.CreateClient();
        client.Authorize(await client.RegisterAndGetTokenAsync());

        using var response = await client.PutAsJsonAsync(
            "/users/me",
            new { displayName = "Ola", bio = (string?)null, city = (string?)null, favoriteCategoryIds = (Guid[])[Guid.CreateVersion7()] });

        response.StatusCode.ShouldBe(HttpStatusCode.BadRequest);
        (await response.ReadProblemCodeAsync()).ShouldBe("Category.NotFound");
    }

    [Fact]
    public async Task Should_ReturnPublicProfileWithAge_When_UserShowsAge()
    {
        using var owner = factory.CreateClient();
        owner.Authorize(await owner.RegisterAndGetTokenAsync());
        var birthDate = DateOnly.FromDateTime(DateTime.UtcNow).AddYears(-30).AddDays(-1);
        (await owner.PutAsJsonAsync("/users/me", new { displayName = "Kuba", bio = "Hi", city = "Kraków", birthDate, interests = Sport }))
            .EnsureSuccessStatusCode();
        var ownerId = await owner.GetMyIdAsync();
        using var viewer = factory.CreateClient();
        viewer.Authorize(await viewer.RegisterAndGetTokenAsync());

        using var response = await viewer.GetAsync(new Uri($"/users/{ownerId}", UriKind.Relative));

        response.StatusCode.ShouldBe(HttpStatusCode.OK);
        var profile = await response.ReadAsAsync<UserProfileResponse>();
        profile.DisplayName.ShouldBe("Kuba");
        profile.Age.ShouldBe(30);
        profile.Interests.ShouldBe(["Sport"]);
        (await response.Content.ReadAsStringAsync()).ShouldNotContain("@vibrent.test");
    }

    [Fact]
    public async Task Should_HideAge_When_UserDoesNotShowIt()
    {
        using var owner = factory.CreateClient();
        owner.Authorize(await owner.RegisterAndGetTokenAsync());
        (await owner.PutAsJsonAsync("/users/me", new { displayName = "Kuba", bio = (string?)null, city = (string?)null, birthDate = "1990-01-01", showAge = false }))
            .EnsureSuccessStatusCode();
        var ownerId = await owner.GetMyIdAsync();
        using var viewer = factory.CreateClient();
        viewer.Authorize(await viewer.RegisterAndGetTokenAsync());

        var profile = (await viewer.GetFromJsonAsync<UserProfileResponse>($"/users/{ownerId}")).ShouldNotBeNull();

        profile.Age.ShouldBeNull();
    }

    [Fact]
    public async Task Should_ReturnNotFound_When_UserDoesNotExist()
    {
        using var client = factory.CreateClient();
        client.Authorize(await client.RegisterAndGetTokenAsync());

        using var response = await client.GetAsync(new Uri($"/users/{Guid.CreateVersion7()}", UriKind.Relative));

        response.StatusCode.ShouldBe(HttpStatusCode.NotFound);
        (await response.ReadProblemCodeAsync()).ShouldBe("User.NotFound");
    }
}
