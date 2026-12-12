using MediatR;
using Vibrent.Api.Notifications;
using Microsoft.EntityFrameworkCore;
using Vibrent.Domain.Applications;
using Vibrent.Domain.Common;
using Vibrent.Domain.Events;
using Vibrent.Domain.Notifications;
using Vibrent.Infrastructure.Persistence;

namespace Vibrent.Api.Features.Admin.ModerateEvent;

internal sealed class ModerateEventHandler(AppDbContext dbContext, TimeProvider timeProvider, Notifier notifier)
    : IRequestHandler<ModerateEventCommand, Result>
{
    public async Task<Result> Handle(ModerateEventCommand command, CancellationToken cancellationToken)
    {
        var @event = await dbContext.Events.SingleOrDefaultAsync(candidate => candidate.Id == command.EventId, cancellationToken);
        if (@event is null)
        {
            return EventErrors.NotFound;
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
            notifier.Notify(applicant, NotificationType.EventCancelled, @event.Id, null, now);
        }

        await dbContext.SaveChangesAsync(cancellationToken);

        return Result.Success();
    }
}
