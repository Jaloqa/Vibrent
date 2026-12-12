using MediatR;
using Microsoft.EntityFrameworkCore;
using Vibrent.Domain.Common;
using Vibrent.Infrastructure.Persistence;

namespace Vibrent.Api.Features.Blocks.RemoveBlock;

internal sealed class RemoveBlockHandler(AppDbContext dbContext) : IRequestHandler<RemoveBlockCommand, Result>
{
    public async Task<Result> Handle(RemoveBlockCommand command, CancellationToken cancellationToken)
    {
        await dbContext.UserBlocks
            .Where(block => block.BlockerId == command.UserId && block.BlockedId == command.BlockedUserId)
            .ExecuteDeleteAsync(cancellationToken);

        return Result.Success();
    }
}
