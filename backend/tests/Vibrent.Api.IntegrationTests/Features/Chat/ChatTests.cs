using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Http.Connections;
using Microsoft.AspNetCore.SignalR.Client;
using Shouldly;
using Vibrent.Api.Features.Chat;
using Vibrent.Api.Features.Chat.ListChatMessages;
using Vibrent.Api.IntegrationTests.Features.Applications;
using Vibrent.Api.IntegrationTests.Features.Events;

namespace Vibrent.Api.IntegrationTests.Features.Chat;

[Collection(ApiFixtureDefinition.Name)]
public sealed class ChatTests(ApiFactory factory)
{
    [Fact]
    public async Task Should_SaveAndListMessages_When_AttendeesWrite()
    {
        var party = await PartyAsync();

        using var first = await party.Participant.PostAsJsonAsync($"/events/{party.EventId}/messages", new { text = "  Cześć wszystkim!  " });
        using var second = await party.Organizer.PostAsJsonAsync($"/events/{party.EventId}/messages", new { text = "Do zobaczenia" });

        first.StatusCode.ShouldBe(HttpStatusCode.Created);
        (await first.ReadAsAsync<ChatMessageResponse>()).Text.ShouldBe("Cześć wszystkim!");
        var page = (await party.Participant.GetFromJsonAsync<ChatMessagePageResponse>($"/events/{party.EventId}/messages")).ShouldNotBeNull();
        page.Items.Select(message => message.Text).ShouldBe(["Do zobaczenia", "Cześć wszystkim!"]);
        page.Items[0].SenderId.ShouldBe(party.OrganizerId);
        page.NextCursor.ShouldBeNull();
    }

    [Fact]
    public async Task Should_PageOlderMessages_When_CursorIsGiven()
    {
        var party = await PartyAsync();
        foreach (var text in Texts)
        {
            (await party.Organizer.PostAsJsonAsync($"/events/{party.EventId}/messages", new { text })).EnsureSuccessStatusCode();
        }

        var newest = (await party.Organizer.GetFromJsonAsync<ChatMessagePageResponse>($"/events/{party.EventId}/messages?limit=2")).ShouldNotBeNull();
        var older = (await party.Organizer.GetFromJsonAsync<ChatMessagePageResponse>(
            $"/events/{party.EventId}/messages?limit=2&cursor={newest.NextCursor}")).ShouldNotBeNull();

        newest.Items.Select(message => message.Text).ShouldBe(["3", "2"]);
        older.Items.Select(message => message.Text).ShouldBe(["1"]);
        older.NextCursor.ShouldBeNull();
    }

    [Fact]
    public async Task Should_ReturnForbidden_When_UserIsNotAttendee()
    {
        var party = await PartyAsync();
        using var stranger = await factory.SignedInClientAsync();

        using var send = await stranger.PostAsJsonAsync($"/events/{party.EventId}/messages", new { text = "Hej" });
        using var list = await stranger.GetAsync(new Uri($"/events/{party.EventId}/messages", UriKind.Relative));

        send.StatusCode.ShouldBe(HttpStatusCode.Forbidden);
        (await send.ReadProblemCodeAsync()).ShouldBe("Chat.NotParticipant");
        list.StatusCode.ShouldBe(HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task Should_ReturnForbidden_When_ApplicationIsOnlyPending()
    {
        using var organizer = await factory.SignedInClientAsync();
        using var applicant = await factory.SignedInClientAsync();
        var @event = await organizer.CreateEventAsync();
        await applicant.ApplyAsync(@event.Id);

        using var response = await applicant.PostAsJsonAsync($"/events/{@event.Id}/messages", new { text = "Hej" });

        response.StatusCode.ShouldBe(HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task Should_ReturnValidationProblem_When_TextIsBlank()
    {
        var party = await PartyAsync();

        using var response = await party.Organizer.PostAsJsonAsync($"/events/{party.EventId}/messages", new { text = "   " });

        response.StatusCode.ShouldBe(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task Should_ReturnConflict_When_EventIsCancelled()
    {
        var party = await PartyAsync();
        (await party.Organizer.PostAsync(new Uri($"/events/{party.EventId}/cancel", UriKind.Relative), null)).EnsureSuccessStatusCode();

        using var response = await party.Participant.PostAsJsonAsync($"/events/{party.EventId}/messages", new { text = "Hej" });

        response.StatusCode.ShouldBe(HttpStatusCode.Conflict);
        (await response.ReadProblemCodeAsync()).ShouldBe("Chat.EventCancelled");
    }

    [Fact]
    public async Task Should_DeliverMessageLive_When_AttendeeJoinedChat()
    {
        var party = await PartyAsync();
        await using var connection = Connect(party.ParticipantToken);
        var received = new TaskCompletionSource<ChatMessageResponse>(TaskCreationOptions.RunContinuationsAsynchronously);
        connection.On<ChatMessageResponse>("ChatMessageReceived", message => received.TrySetResult(message));
        await connection.StartAsync();

        (await connection.InvokeAsync<bool>("JoinEventChat", party.EventId)).ShouldBeTrue();
        (await party.Organizer.PostAsJsonAsync($"/events/{party.EventId}/messages", new { text = "Na żywo" })).EnsureSuccessStatusCode();

        var message = await received.Task.WaitAsync(TimeSpan.FromSeconds(10));
        message.Text.ShouldBe("Na żywo");
        message.SenderId.ShouldBe(party.OrganizerId);
    }

    [Fact]
    public async Task Should_RefuseToJoinChat_When_UserIsNotAttendee()
    {
        var party = await PartyAsync();
        using var client = factory.CreateClient();
        await using var connection = Connect(await client.RegisterAndGetTokenAsync());
        await connection.StartAsync();

        (await connection.InvokeAsync<bool>("JoinEventChat", party.EventId)).ShouldBeFalse();
    }

    [Fact]
    public async Task Should_AcceptAccessTokenFromQuery_When_NegotiatingRealtimeConnection()
    {
        using var client = factory.CreateClient();
        var token = await client.RegisterAndGetTokenAsync();

        using var anonymous = await client.PostAsync(new Uri("/hubs/realtime/negotiate?negotiateVersion=1", UriKind.Relative), null);
        using var withToken = await client.PostAsync(
            new Uri($"/hubs/realtime/negotiate?negotiateVersion=1&access_token={token}", UriKind.Relative), null);

        anonymous.StatusCode.ShouldBe(HttpStatusCode.Unauthorized);
        withToken.StatusCode.ShouldBe(HttpStatusCode.OK);
    }

    private static readonly string[] Texts = ["1", "2", "3"];

    private HubConnection Connect(string token) => new HubConnectionBuilder()
        .WithUrl(new Uri(factory.Server.BaseAddress, "/hubs/realtime"), options =>
        {
            options.Transports = HttpTransportType.LongPolling;
            options.HttpMessageHandlerFactory = _ => factory.Server.CreateHandler();
            options.AccessTokenProvider = () => Task.FromResult<string?>(token);
        })
        .Build();

    private async Task<Party> PartyAsync()
    {
        using var participantSetup = factory.CreateClient();
        var participantToken = await participantSetup.RegisterAndGetTokenAsync();
        var participant = factory.CreateClient().Authorize(participantToken);
        var organizer = await factory.SignedInClientAsync();
        var @event = await organizer.CreateEventAsync();
        var participantId = await participant.GetMyIdAsync();
        await factory.SeedApplicationAsync(@event.Id, participantId, accept: true);

        return new Party(organizer, participant, participantToken, @event.Id, await organizer.GetMyIdAsync());
    }

    private sealed record Party(HttpClient Organizer, HttpClient Participant, string ParticipantToken, Guid EventId, Guid OrganizerId);
}
