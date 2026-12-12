using Vibrent.Api.Features.Blocks.AddBlock;
using Vibrent.Api.Features.Blocks.ListBlocks;
using Vibrent.Api.Features.Blocks.RemoveBlock;

namespace Vibrent.Api.Features.Blocks;

internal static class BlocksEndpoints
{
    public static IEndpointRouteBuilder MapBlocksEndpoints(this IEndpointRouteBuilder routes)
    {
        var group = routes.MapGroup("/users/me/blocks").WithTags("Blocks");

        group.MapListBlocks();
        group.MapAddBlock();
        group.MapRemoveBlock();

        return routes;
    }
}
