using MediatR;

namespace Vibrent.Api.Features.Swipes.GetSuperLikes;

public sealed record GetSuperLikesQuery(Guid UserId) : IRequest<SuperLikesResponse>;

public sealed record SuperLikesResponse(int Limit, int Remaining, DateTimeOffset? NextAvailableAt);
