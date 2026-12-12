using MediatR;
using Microsoft.EntityFrameworkCore;
using Vibrent.Api.Common.Pagination;
using Vibrent.Infrastructure.Persistence;

namespace Vibrent.Api.Features.Blocks.ListBlocks;

internal sealed class ListBlocksHandler(AppDbContext dbContext)
    : IRequestHandler<ListBlocksQuery, PagedResponse<BlockedUserResponse>>
{
    public Task<PagedResponse<BlockedUserResponse>> Handle(ListBlocksQuery query, CancellationToken cancellationToken) =>
        (from block in dbContext.UserBlocks.AsNoTracking()
         join user in dbContext.Users on block.BlockedId equals user.Id
         where block.BlockerId == query.UserId
         orderby block.CreatedAt descending, block.BlockedId
         select new BlockedUserResponse(user.Id, user.DisplayName, user.AvatarUrl, block.CreatedAt))
        .ToPagedResponseAsync(query, cancellationToken);
}
