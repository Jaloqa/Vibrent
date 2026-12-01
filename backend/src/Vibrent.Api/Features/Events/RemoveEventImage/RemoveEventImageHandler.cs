using MediatR;
using Microsoft.EntityFrameworkCore;
using Vibrent.Api.Common.Media;
using Vibrent.Domain.Common;
using Vibrent.Domain.Events;
using Vibrent.Infrastructure.Persistence;
using Vibrent.Infrastructure.Storage;

namespace Vibrent.Api.Features.Events.RemoveEventImage;

internal sealed class RemoveEventImageHandler(AppDbContext dbContext, IFileStorage storage, TimeProvider timeProvider)
    : IRequestHandler<RemoveEventImageCommand, Result>
{
    public async Task<Result> Handle(RemoveEventImageCommand command, CancellationToken cancellationToken)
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

        var previousImageUrl = @event.ImageUrl;
        var change = @event.ChangeImage(null, timeProvider.GetUtcNow());
        if (change.IsFailure)
        {
            return change;
        }

        await dbContext.SaveChangesAsync(cancellationToken);
        await storage.DeleteStoredAsync(previousImageUrl, cancellationToken);

        return Result.Success();
    }
}
