using MediatR;
using Vibrent.Domain.Swipes;
using Vibrent.Infrastructure.Persistence;

namespace Vibrent.Api.Features.Swipes.GetSuperLikes;

internal sealed class GetSuperLikesHandler(AppDbContext dbContext, TimeProvider timeProvider)
    : IRequestHandler<GetSuperLikesQuery, SuperLikesResponse>
{
    public async Task<SuperLikesResponse> Handle(GetSuperLikesQuery query, CancellationToken cancellationToken)
    {
        var since = SuperLikePool.WindowStart(timeProvider.GetUtcNow());
        var used = await dbContext.Swipes.CountSuperLikesSinceAsync(query.UserId, since, cancellationToken);
        var remaining = SuperLikePool.Remaining(used);
        DateTimeOffset? nextAvailableAt = remaining > 0
            ? null
            : await dbContext.Swipes.OldestSuperLikeSinceAsync(query.UserId, since, cancellationToken) + SuperLikePool.Window;

        return new SuperLikesResponse(SuperLikePool.DailyLimit, remaining, nextAvailableAt);
    }
}
