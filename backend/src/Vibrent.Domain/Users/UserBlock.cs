using Vibrent.Domain.Common;

namespace Vibrent.Domain.Users;

public sealed class UserBlock
{
    private UserBlock()
    {
    }

    public Guid BlockerId { get; private set; }

    public Guid BlockedId { get; private set; }

    public DateTimeOffset CreatedAt { get; private set; }

    public static Result<UserBlock> Create(Guid blockerId, Guid blockedId, DateTimeOffset now) =>
        blockerId == blockedId
            ? UserErrors.CannotBlockSelf
            : new UserBlock { BlockerId = blockerId, BlockedId = blockedId, CreatedAt = now };
}
