using MediatR;
using Microsoft.EntityFrameworkCore;
using Vibrent.Domain.Common;
using Vibrent.Infrastructure.Persistence;

namespace Vibrent.Api.Features.Notifications.MarkAllNotificationsRead;

internal sealed class MarkAllNotificationsReadHandler(AppDbContext dbContext, TimeProvider timeProvider)
    : IRequestHandler<MarkAllNotificationsReadCommand, Result>
{
    public async Task<Result> Handle(MarkAllNotificationsReadCommand command, CancellationToken cancellationToken)
    {
        var now = timeProvider.GetUtcNow();
        await dbContext.Notifications
            .Where(notification => notification.UserId == command.UserId && notification.ReadAt == null)
            .ExecuteUpdateAsync(setters => setters.SetProperty(notification => notification.ReadAt, now), cancellationToken);

        return Result.Success();
    }
}
