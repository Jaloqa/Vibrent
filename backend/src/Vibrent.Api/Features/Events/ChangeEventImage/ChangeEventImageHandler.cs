using MediatR;
using Microsoft.EntityFrameworkCore;
using Vibrent.Api.Common.Media;
using Vibrent.Domain.Common;
using Vibrent.Domain.Events;
using Vibrent.Infrastructure.Persistence;
using Vibrent.Infrastructure.Storage;

namespace Vibrent.Api.Features.Events.ChangeEventImage;

internal sealed class ChangeEventImageHandler(AppDbContext dbContext, IFileStorage storage, TimeProvider timeProvider)
    : IRequestHandler<ChangeEventImageCommand, Result<EventResponse>>
{
    public async Task<Result<EventResponse>> Handle(ChangeEventImageCommand command, CancellationToken cancellationToken)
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

        var format = await ImageFormat.DetectAsync(command.Content, cancellationToken);
        if (format is null)
        {
            return MediaErrors.UnsupportedImage;
        }

        var now = timeProvider.GetUtcNow();
        var key = MediaPaths.NewKey(MediaPaths.EventsFolder, format);
        var previousImageUrl = @event.ImageUrl;
        var change = @event.ChangeImage(MediaPaths.ToUrl(key), now);
        if (change.IsFailure)
        {
            return change.Error!;
        }

        await storage.UploadAsync(key, command.Content, format.ContentType, cancellationToken);
        await dbContext.SaveChangesAsync(cancellationToken);
        await storage.DeleteStoredAsync(previousImageUrl, cancellationToken);

        var response = await dbContext.FindEventResponseAsync(@event.Id, now, cancellationToken);

        return response!;
    }
}
