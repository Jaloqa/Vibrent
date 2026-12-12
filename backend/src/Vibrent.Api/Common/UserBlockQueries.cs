using Vibrent.Infrastructure.Persistence;

namespace Vibrent.Api.Common;

internal static class UserBlockQueries
{
    public static IQueryable<Guid> BlockedOrBlocking(this AppDbContext dbContext, Guid userId) =>
        dbContext.UserBlocks
            .Where(block => block.BlockerId == userId)
            .Select(block => block.BlockedId)
            .Concat(dbContext.UserBlocks
                .Where(block => block.BlockedId == userId)
                .Select(block => block.BlockerId));

    public static IQueryable<bool> AreBlocked(this AppDbContext dbContext, Guid userId, Guid otherUserId) =>
        dbContext.UserBlocks
            .Where(block => (block.BlockerId == userId && block.BlockedId == otherUserId)
                || (block.BlockerId == otherUserId && block.BlockedId == userId))
            .Select(_ => true);
}
