using MediatR;
using Vibrent.Domain.Common;

namespace Vibrent.Api.Features.Users.ChangeAvatar;

public sealed record ChangeAvatarCommand(Guid UserId, Stream Content, long Length) : IRequest<Result<ProfileResponse>>, ICommand;
