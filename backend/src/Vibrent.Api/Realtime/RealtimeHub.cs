using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using Vibrent.Api.Common;
using Vibrent.Domain.Chat;
using Vibrent.Infrastructure.Persistence;

namespace Vibrent.Api.Realtime;

internal sealed class RealtimeHub(AppDbContext dbContext) : Hub
{
    public const string Path = "/hubs/realtime";

    public override async Task OnConnectedAsync()
    {
        var userId = Context.User!.GetUserId();
        await Groups.AddToGroupAsync(Context.ConnectionId, RealtimeGroups.User(userId), Context.ConnectionAborted);
        await base.OnConnectedAsync();
    }

    public async Task<bool> JoinEventChat(Guid eventId)
    {
        var @event = await dbContext.Events.AsNoTracking()
            .SingleOrDefaultAsync(candidate => candidate.Id == eventId, Context.ConnectionAborted);
        if (@event is null)
        {
            return false;
        }

        var attendees = await dbContext.AttendeeIdsAsync(@event, Context.ConnectionAborted);
        if (!ChatMessage.CanRead(attendees, Context.User!.GetUserId()))
        {
            return false;
        }

        await Groups.AddToGroupAsync(Context.ConnectionId, RealtimeGroups.EventChat(eventId), Context.ConnectionAborted);
        return true;
    }

    public Task LeaveEventChat(Guid eventId) =>
        Groups.RemoveFromGroupAsync(Context.ConnectionId, RealtimeGroups.EventChat(eventId), Context.ConnectionAborted);
}
