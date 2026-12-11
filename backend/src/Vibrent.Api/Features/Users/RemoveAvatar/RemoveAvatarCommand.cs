using MediatR;
using Vibrent.Domain.Common;

namespace Vibrent.Api.Features.Users.RemoveAvatar;

public sealed record RemoveAvatarCommand(Guid UserId) : IRequest<Result>, ICommand;
