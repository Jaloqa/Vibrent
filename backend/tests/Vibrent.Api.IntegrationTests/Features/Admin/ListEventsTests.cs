using System.Net;
using Shouldly;
using Vibrent.Api.Common;
using Vibrent.Api.Common.Pagination;
using Vibrent.Api.Features.Admin.ListEvents;
using Vibrent.Api.IntegrationTests.Features.Applications;
using Vibrent.Api.IntegrationTests.Features.Events;

namespace Vibrent.Api.IntegrationTests.Features.Admin;

[Collection(ApiFixtureDefinition.Name)]
public sealed class ListEventsTests(ApiFactory factory)
{
    [Fact]
    public async Task Should_FindEventOfAnotherUser_When_SearchMatchesPartOfTitle()
    {
        using var admin = await factory.SignedInAdminAsync();
        using var organizer = await factory.SignedInClientAsync();
        var title = $"Moderation {Guid.NewGuid():N}";
        var created = await organizer.CreateEventAsync(EventsTestData.ValidRequest(capacity: 5, title: title));

        using var response = await admin.GetAsync($"/admin/events?search={title[^12..].ToUpperInvariant()}");

        response.StatusCode.ShouldBe(HttpStatusCode.OK);
        var item = (await response.ReadAsAsync<PagedResponse<AdminEventResponse>>()).Items.ShouldHaveSingleItem();
        item.Id.ShouldBe(created.Id);
        item.Title.ShouldBe(title);
        item.Capacity.ShouldBe(5);
        item.Status.ShouldBe(EventState.Active);
    }

    [Fact]
    public async Task Should_ShowCancelledState_When_AdminCancelledEvent()
    {
        using var admin = await factory.SignedInAdminAsync();
        using var organizer = await factory.SignedInClientAsync();
        var title = $"Moderation {Guid.NewGuid():N}";
        var created = await organizer.CreateEventAsync(EventsTestData.ValidRequest(title: title));
        (await admin.PostAsync($"/admin/events/{created.Id}/cancel", content: null)).EnsureSuccessStatusCode();

        using var response = await admin.GetAsync($"/admin/events?search={title}");

        (await response.ReadAsAsync<PagedResponse<AdminEventResponse>>()).Items.ShouldHaveSingleItem()
            .Status.ShouldBe(EventState.Cancelled);
    }

    [Fact]
    public async Task Should_ReturnForbidden_When_CallerIsNotAdmin()
    {
        using var participant = await factory.SignedInClientAsync();

        using var response = await participant.GetAsync("/admin/events");

        response.StatusCode.ShouldBe(HttpStatusCode.Forbidden);
    }
}
