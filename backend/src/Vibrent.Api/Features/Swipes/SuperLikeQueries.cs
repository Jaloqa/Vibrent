using Microsoft.EntityFrameworkCore;
using Vibrent.Domain.Swipes;

namespace Vibrent.Api.Features.Swipes;

internal static class SuperLikeQueries
{
    public static Task<int> CountSuperLikesSinceAsync(
        this IQueryable<Swipe> swipes,
        Guid userId,
        DateTimeOffset since,
        CancellationToken cancellationToken) =>
        swipes.CountAsync(
            swipe => swipe.UserId == userId && swipe.Decision == SwipeDecision.SuperLike && swipe.CreatedAt > since,
            cancellationToken);

    public static Task<DateTimeOffset> OldestSuperLikeSinceAsync(
        this IQueryable<Swipe> swipes,
        Guid userId,
        DateTimeOffset since,
        CancellationToken cancellationToken) =>
        swipes
            .Where(swipe => swipe.UserId == userId && swipe.Decision == SwipeDecision.SuperLike && swipe.CreatedAt > since)
            .MinAsync(swipe => swipe.CreatedAt, cancellationToken);
}
