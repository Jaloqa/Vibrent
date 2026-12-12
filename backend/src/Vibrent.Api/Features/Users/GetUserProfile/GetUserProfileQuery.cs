using MediatR;
using Vibrent.Domain.Common;

namespace Vibrent.Api.Features.Users.GetUserProfile;

public sealed record GetUserProfileQuery(Guid UserId, Guid ViewerId) : IRequest<Result<UserProfileResponse>>;
