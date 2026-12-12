using System.Security.Claims;
using MediatR;
using Vibrent.Api.Common;

namespace Vibrent.Api.Features.Swipes.GetSuperLikes;

internal static class GetSuperLikesEndpoint
{
    public static RouteHandlerBuilder MapGetSuperLikes(this IEndpointRouteBuilder routes) => routes
        .MapGet("/users/me/super-likes", async (ClaimsPrincipal principal, ISender sender, CancellationToken cancellationToken) =>
            Results.Ok(await sender.Send(new GetSuperLikesQuery(principal.GetUserId()), cancellationToken)))
        .WithName("GetSuperLikes")
        .WithTags("Swipes")
        .RequireAuthorization(AuthorizationPolicies.User)
        .Produces<SuperLikesResponse>()
        .ProducesProblem(StatusCodes.Status401Unauthorized);
}
