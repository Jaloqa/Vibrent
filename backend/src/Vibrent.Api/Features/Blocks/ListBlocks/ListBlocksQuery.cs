using MediatR;
using Vibrent.Api.Common.Pagination;

namespace Vibrent.Api.Features.Blocks.ListBlocks;

public sealed record ListBlocksQuery(Guid UserId, int Page, int PageSize)
    : IRequest<PagedResponse<BlockedUserResponse>>, IPagedQuery;
