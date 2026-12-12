using MediatR;
using Microsoft.EntityFrameworkCore;
using Vibrent.Domain.Common;
using Vibrent.Infrastructure.Persistence;

namespace Vibrent.Api.Features.Notifications.MarkNotificationRead;

internal sealed class MarkNotificationReadHandler(AppDbContext dbContext, TimeProvider timeProvider)
    : IRequestHandler<MarkNotificationReadCommand, Result>
{
    public async Task<Result> Handle(MarkNotificationReadCommand command, CancellationToken cancellationToken)
    {
        var notification = await dbContext.Notifications.SingleOrDefaultAsync(
            candidate => candidate.Id == command.NotificationId && candidate.UserId == command.UserId,
            cancellationToken);
        if (notification is null)
        {
            return NotificationErrors.NotFound;
        }

        notification.MarkRead(timeProvider.GetUtcNow());
        await dbContext.SaveChangesAsync(cancellationToken);

        return Result.Success();
    }
}
