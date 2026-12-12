using Microsoft.EntityFrameworkCore;
using Vibrent.Domain.Applications;
using Vibrent.Domain.Events;
using Vibrent.Infrastructure.Persistence;

namespace Vibrent.Api.Common;

internal static class AttendeeQueries
{
    public static IQueryable<Guid> AcceptedParticipantIds(this AppDbContext dbContext, Guid eventId) =>
        dbContext.Applications
            .Where(application => application.EventId == eventId && application.Status == ApplicationStatus.Accepted)
            .Select(application => application.UserId);

    public static async Task<HashSet<Guid>> AttendeeIdsAsync(
        this AppDbContext dbContext,
        Event forEvent,
        CancellationToken cancellationToken)
    {
        var participants = await dbContext.AcceptedParticipantIds(forEvent.Id).ToListAsync(cancellationToken);

        return [forEvent.OrganizerId, .. participants];
    }
}
