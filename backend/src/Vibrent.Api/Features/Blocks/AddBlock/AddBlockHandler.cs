using MediatR;
using Microsoft.EntityFrameworkCore;
using Vibrent.Domain.Applications;
using Vibrent.Domain.Common;
using Vibrent.Domain.Users;
using Vibrent.Infrastructure.Persistence;

namespace Vibrent.Api.Features.Blocks.AddBlock;

internal sealed class AddBlockHandler(AppDbContext dbContext, TimeProvider timeProvider) : IRequestHandler<AddBlockCommand, Result>
{
    public async Task<Result> Handle(AddBlockCommand command, CancellationToken cancellationToken)
    {
        if (!await dbContext.Users.AnyAsync(user => user.Id == command.BlockedUserId, cancellationToken))
        {
            return UserErrors.NotFound;
        }

        var exists = await dbContext.UserBlocks.AnyAsync(
            block => block.BlockerId == command.UserId && block.BlockedId == command.BlockedUserId,
            cancellationToken);
        if (exists)
        {
            return Result.Success();
        }

        var block = UserBlock.Create(command.UserId, command.BlockedUserId, timeProvider.GetUtcNow());
        if (block.IsFailure)
        {
            return block.Error!;
        }

        dbContext.UserBlocks.Add(block.Value);
        await WithdrawSharedApplicationsAsync(command.UserId, command.BlockedUserId, cancellationToken);
        await dbContext.SaveChangesAsync(cancellationToken);

        return Result.Success();
    }

    private async Task WithdrawSharedApplicationsAsync(Guid userId, Guid otherUserId, CancellationToken cancellationToken)
    {
        var shared = await (
                from application in dbContext.Applications
                join @event in dbContext.Events on application.EventId equals @event.Id
                where (application.Status == ApplicationStatus.Pending || application.Status == ApplicationStatus.Accepted)
                    && ((application.UserId == userId && @event.OrganizerId == otherUserId)
                        || (application.UserId == otherUserId && @event.OrganizerId == userId))
                select new { Application = application, Event = @event })
            .ToListAsync(cancellationToken);

        foreach (var pair in shared)
        {
            pair.Application.Withdraw(pair.Event);
        }
    }
}
