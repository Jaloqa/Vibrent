using MediatR;
using Microsoft.EntityFrameworkCore;
using Vibrent.Api.Common.Media;
using Vibrent.Domain.Common;
using Vibrent.Domain.Users;
using Vibrent.Infrastructure.Persistence;
using Vibrent.Infrastructure.Storage;

namespace Vibrent.Api.Features.Users.ChangeAvatar;

internal sealed class ChangeAvatarHandler(AppDbContext dbContext, IFileStorage storage)
    : IRequestHandler<ChangeAvatarCommand, Result<ProfileResponse>>
{
    public async Task<Result<ProfileResponse>> Handle(ChangeAvatarCommand command, CancellationToken cancellationToken)
    {
        var user = await dbContext.Users.SingleOrDefaultAsync(candidate => candidate.Id == command.UserId, cancellationToken);
        if (user is null)
        {
            return UserErrors.NotFound;
        }

        var format = await ImageFormat.DetectAsync(command.Content, cancellationToken);
        if (format is null)
        {
            return MediaErrors.UnsupportedImage;
        }

        var key = MediaPaths.NewKey(MediaPaths.AvatarsFolder, format);
        await storage.UploadAsync(key, command.Content, format.ContentType, cancellationToken);

        var previousAvatarUrl = user.AvatarUrl;
        user.ChangeAvatar(MediaPaths.ToUrl(key));
        await dbContext.SaveChangesAsync(cancellationToken);
        await storage.DeleteStoredAsync(previousAvatarUrl, cancellationToken);

        return new ProfileResponse(
            user.Id,
            user.Email,
            user.DisplayName,
            user.Bio,
            user.AvatarUrl,
            user.City,
            user.Role.ToString());
    }
}
