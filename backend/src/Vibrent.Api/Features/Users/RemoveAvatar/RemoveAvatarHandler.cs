using MediatR;
using Microsoft.EntityFrameworkCore;
using Vibrent.Api.Common.Media;
using Vibrent.Domain.Common;
using Vibrent.Domain.Users;
using Vibrent.Infrastructure.Persistence;
using Vibrent.Infrastructure.Storage;

namespace Vibrent.Api.Features.Users.RemoveAvatar;

internal sealed class RemoveAvatarHandler(AppDbContext dbContext, IFileStorage storage) : IRequestHandler<RemoveAvatarCommand, Result>
{
    public async Task<Result> Handle(RemoveAvatarCommand command, CancellationToken cancellationToken)
    {
        var user = await dbContext.Users.SingleOrDefaultAsync(candidate => candidate.Id == command.UserId, cancellationToken);
        if (user is null)
        {
            return UserErrors.NotFound;
        }

        var previousAvatarUrl = user.AvatarUrl;
        user.ChangeAvatar(null);
        await dbContext.SaveChangesAsync(cancellationToken);
        await storage.DeleteStoredAsync(previousAvatarUrl, cancellationToken);

        return Result.Success();
    }
}
