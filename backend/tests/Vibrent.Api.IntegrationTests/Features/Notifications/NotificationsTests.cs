using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Http.Connections;
using Microsoft.AspNetCore.SignalR.Client;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Shouldly;
using Vibrent.Api.Common.Pagination;
using Vibrent.Api.Features.Notifications.GetUnreadCount;
using Vibrent.Api.Features.Notifications.ListNotifications;
using Vibrent.Api.IntegrationTests.Features.Applications;
using Vibrent.Api.IntegrationTests.Features.Events;
using Vibrent.Api.Notifications;
using Vibrent.Domain.Notifications;

namespace Vibrent.Api.IntegrationTests.Features.Notifications;

[Collection(ApiFixtureDefinition.Name)]
public sealed class NotificationsTests(ApiFactory factory)
{
    [Fact]
    public async Task Should_NotifyOrganizer_When_SomeoneApplies()
    {
        var people = await PeopleAsync();
        var @event = await people.Organizer.CreateEventAsync();

        await people.Participant.ApplyAsync(@event.Id);

        var notification = (await ListAsync(people.Organizer)).ShouldHaveSingleItem();
        notification.Type.ShouldBe(NotificationType.ApplicationReceived);
        notification.EventId.ShouldBe(@event.Id);
        notification.EventTitle.ShouldBe(@event.Title);
        notification.ActorId.ShouldBe(people.ParticipantId);
        notification.ReadAt.ShouldBeNull();
        (await UnreadAsync(people.Organizer)).ShouldBe(1);
        (await ListAsync(people.Participant)).ShouldBeEmpty();
    }

    [Fact]
    public async Task Should_NotifyApplicant_When_OrganizerDecides()
    {
        var people = await PeopleAsync();
        var @event = await people.Organizer.CreateEventAsync();
        var applicationId = await people.Participant.ApplyAsync(@event.Id);

        (await people.Organizer.DecideAsync(applicationId, "Accepted")).EnsureSuccessStatusCode();

        var notification = (await ListAsync(people.Participant)).ShouldHaveSingleItem();
        notification.Type.ShouldBe(NotificationType.ApplicationAccepted);
        notification.ActorId.ShouldBe(people.OrganizerId);
    }

    [Fact]
    public async Task Should_NotifyOrganizer_When_ApplicantWithdraws()
    {
        var people = await PeopleAsync();
        var @event = await people.Organizer.CreateEventAsync();
        var applicationId = await people.Participant.ApplyAsync(@event.Id);

        (await people.Participant.WithdrawAsync(applicationId)).EnsureSuccessStatusCode();

        (await ListAsync(people.Organizer)).Select(notification => notification.Type)
            .ShouldBe([NotificationType.ApplicationWithdrawn, NotificationType.ApplicationReceived]);
    }

    [Fact]
    public async Task Should_NotifyApplicants_When_EventIsCancelled()
    {
        var people = await PeopleAsync();
        var @event = await people.Organizer.CreateEventAsync();
        await people.Participant.ApplyAsync(@event.Id);

        (await people.Organizer.PostAsync(new Uri($"/events/{@event.Id}/cancel", UriKind.Relative), null)).EnsureSuccessStatusCode();

        (await ListAsync(people.Participant)).ShouldHaveSingleItem().Type.ShouldBe(NotificationType.EventCancelled);
    }

    [Fact]
    public async Task Should_MarkNotificationsRead_When_UserOpensThem()
    {
        var people = await PeopleAsync();
        var first = await people.Organizer.CreateEventAsync();
        var second = await people.Organizer.CreateEventAsync();
        await people.Participant.ApplyAsync(first.Id);
        await people.Participant.ApplyAsync(second.Id);
        var notifications = await ListAsync(people.Organizer);

        using var read = await people.Organizer.PostAsync(new Uri($"/notifications/{notifications[0].Id}/read", UriKind.Relative), null);
        read.StatusCode.ShouldBe(HttpStatusCode.NoContent);
        (await UnreadAsync(people.Organizer)).ShouldBe(1);

        using var readAll = await people.Organizer.PostAsync(new Uri("/notifications/read-all", UriKind.Relative), null);
        readAll.StatusCode.ShouldBe(HttpStatusCode.NoContent);
        (await UnreadAsync(people.Organizer)).ShouldBe(0);
    }

    [Fact]
    public async Task Should_ReturnNotFound_When_NotificationBelongsToSomeoneElse()
    {
        var people = await PeopleAsync();
        var @event = await people.Organizer.CreateEventAsync();
        await people.Participant.ApplyAsync(@event.Id);
        var notification = (await ListAsync(people.Organizer)).ShouldHaveSingleItem();

        using var response = await people.Participant.PostAsync(new Uri($"/notifications/{notification.Id}/read", UriKind.Relative), null);

        response.StatusCode.ShouldBe(HttpStatusCode.NotFound);
        (await response.ReadProblemCodeAsync()).ShouldBe("Notification.NotFound");
    }

    [Fact]
    public async Task Should_PushNotificationsChanged_When_SomeoneApplies()
    {
        var people = await PeopleAsync();
        var @event = await people.Organizer.CreateEventAsync();
        await using var connection = new HubConnectionBuilder()
            .WithUrl(new Uri(factory.Server.BaseAddress, "/hubs/realtime"), options =>
            {
                options.Transports = HttpTransportType.LongPolling;
                options.HttpMessageHandlerFactory = _ => factory.Server.CreateHandler();
                options.AccessTokenProvider = () => Task.FromResult<string?>(people.OrganizerToken);
            })
            .Build();
        var changed = new TaskCompletionSource(TaskCreationOptions.RunContinuationsAsynchronously);
        connection.On("NotificationsChanged", () => changed.TrySetResult());
        await connection.StartAsync();

        await people.Participant.ApplyAsync(@event.Id);

        await changed.Task.WaitAsync(TimeSpan.FromSeconds(10));
    }

    [Fact]
    public async Task Should_SendEmail_When_DispatcherRuns()
    {
        var people = await PeopleAsync();
        var @event = await people.Organizer.CreateEventAsync();
        var applicationId = await people.Participant.ApplyAsync(@event.Id);
        (await people.Organizer.DecideAsync(applicationId, "Accepted")).EnsureSuccessStatusCode();

        await DispatchEmailsAsync();

        var email = factory.Emails.SentTo(people.ParticipantEmail).ShouldHaveSingleItem();
        email.Subject.ShouldBe($"Jesteś na liście: {@event.Title}");
        email.HtmlBody.ShouldContain($"/#/app/meeting/{@event.Id}");
        factory.Emails.SentTo(people.OrganizerEmail).ShouldHaveSingleItem().Subject.ShouldStartWith("Nowe zgłoszenie");
        await using var dbContext = factory.CreateDbContext();
        (await dbContext.Notifications.Where(notification => notification.UserId == people.ParticipantId).SingleAsync())
            .EmailStatus.ShouldBe(EmailStatus.Sent);
    }

    [Fact]
    public async Task Should_SkipEmail_When_UserTurnedEmailsOff()
    {
        var people = await PeopleAsync();
        (await people.Organizer.PutAsJsonAsync("/users/me", new { displayName = "Organizer", emailNotifications = false })).EnsureSuccessStatusCode();
        var @event = await people.Organizer.CreateEventAsync();
        await people.Participant.ApplyAsync(@event.Id);

        await DispatchEmailsAsync();

        factory.Emails.SentTo(people.OrganizerEmail).ShouldBeEmpty();
        await using var dbContext = factory.CreateDbContext();
        (await dbContext.Notifications.Where(notification => notification.UserId == people.OrganizerId).SingleAsync())
            .EmailStatus.ShouldBe(EmailStatus.Skipped);
    }

    [Fact]
    public async Task Should_RemindAttendeesOnce_When_EventStartsWithinADay()
    {
        var people = await PeopleAsync();
        var @event = await people.Organizer.CreateEventAsync();
        await factory.SeedApplicationAsync(@event.Id, people.ParticipantId, accept: true);
        await using (var dbContext = factory.CreateDbContext())
        {
            await dbContext.Events
                .Where(candidate => candidate.Id == @event.Id)
                .ExecuteUpdateAsync(setters => setters.SetProperty(candidate => candidate.StartsAt, DateTimeOffset.UtcNow.AddHours(3)));
        }

        await ScheduleRemindersAsync();
        await ScheduleRemindersAsync();

        (await ListAsync(people.Participant)).ShouldHaveSingleItem().Type.ShouldBe(NotificationType.EventReminder);
        (await ListAsync(people.Organizer)).ShouldHaveSingleItem().Type.ShouldBe(NotificationType.EventReminder);
    }

    private async Task DispatchEmailsAsync()
    {
        await using var scope = factory.Services.CreateAsyncScope();
        while (await scope.ServiceProvider.GetRequiredService<NotificationEmailDispatcher>().DispatchAsync(CancellationToken.None) > 0)
        {
        }
    }

    private async Task ScheduleRemindersAsync()
    {
        await using var scope = factory.Services.CreateAsyncScope();
        await scope.ServiceProvider.GetRequiredService<EventReminderScheduler>().ScheduleAsync(CancellationToken.None);
    }

    private static async Task<IReadOnlyList<NotificationResponse>> ListAsync(HttpClient client) =>
        (await client.GetFromJsonAsync<PagedResponse<NotificationResponse>>("/notifications", ApiClientExtensions.JsonOptions))
            .ShouldNotBeNull().Items;

    private static async Task<int> UnreadAsync(HttpClient client) =>
        (await client.GetFromJsonAsync<UnreadCountResponse>("/notifications/unread-count")).ShouldNotBeNull().Count;

    private async Task<People> PeopleAsync()
    {
        var organizerEmail = ApiClientExtensions.UniqueEmail();
        var participantEmail = ApiClientExtensions.UniqueEmail();
        var organizer = factory.CreateClient();
        var organizerToken = await organizer.RegisterAndGetTokenAsync(organizerEmail);
        organizer.Authorize(organizerToken);
        var participant = factory.CreateClient();
        participant.Authorize(await participant.RegisterAndGetTokenAsync(participantEmail));

        return new People(
            organizer,
            participant,
            organizerToken,
            organizerEmail,
            participantEmail,
            await organizer.GetMyIdAsync(),
            await participant.GetMyIdAsync());
    }

    private sealed record People(
        HttpClient Organizer,
        HttpClient Participant,
        string OrganizerToken,
        string OrganizerEmail,
        string ParticipantEmail,
        Guid OrganizerId,
        Guid ParticipantId);
}
