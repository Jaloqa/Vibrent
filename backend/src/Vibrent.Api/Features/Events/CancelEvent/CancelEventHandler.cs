using MediatR;
using Vibrent.Api.Notifications;
using Microsoft.EntityFrameworkCore;
using Vibrent.Domain.Applications;
using Vibrent.Domain.Common;
using Vibrent.Domain.Events;
using Vibrent.Domain.Notifications;
using Vibrent.Infrastructure.Persistence;

namespace Vibrent.Api.Features.Events.CancelEvent;

internal sealed class CancelEventHandler(AppDbContext dbContext, TimeProvider timeProvider, Notifier notifier)
    : IRequestHandler<CancelEventCommand, Result>
{
    public async Task<Result> Handle(CancelEventCommand command, CancellationToken cancellationToken)
    {
        var @event = await dbContext.Events.SingleOrDefaultAsync(candidate => candidate.Id == command.EventId, cancellationToken);
        if (@event is null)
        {
            return EventErrors.NotFound;
        }

        if (@event.OrganizerId != command.OrganizerId)
        {
            return EventErrors.NotOrganizer;
        }

        var result = @event.Cancel();
        if (result.IsFailure)
        {
            return result;
        }

        var applicants = await dbContext.Applications
            .Where(application => application.EventId == @event.Id
                && (application.Status == ApplicationStatus.Pending || application.Status == ApplicationStatus.Accepted))
            .Select(application => application.UserId)
            .ToListAsync(cancellationToken);
        var now = timeProvider.GetUtcNow();
        foreach (var applicant in applicants)
        {
            notifier.Notify(applicant, NotificationType.EventCancelled, @event.Id, command.OrganizerId, now);
        }

        await dbContext.SaveChangesAsync(cancellationToken);

        return Result.Success();
    }
}
