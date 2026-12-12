using System.Security.Claims;
using MediatR;
using Vibrent.Api.Common;

namespace Vibrent.Api.Features.Users.GetUserProfile;

internal static class GetUserProfileEndpoint
{
    public static RouteHandlerBuilder MapGetUserProfile(this IEndpointRouteBuilder routes) => routes
        .MapGet("/{userId:guid}", async (
            Guid userId,
            ClaimsPrincipal principal,
            ISender sender,
            CancellationToken cancellationToken) =>
        {
            var result = await sender.Send(new GetUserProfileQuery(userId, principal.GetUserId()), cancellationToken);

            return result.IsSuccess
                ? Results.Ok(result.Value)
                : result.Error!.ToProblem();
        })
        .WithName("GetUserProfile")
        .RequireAuthorization(AuthorizationPolicies.User)
        .Produces<UserProfileResponse>()
        .ProducesProblem(StatusCodes.Status401Unauthorized)
        .ProducesProblem(StatusCodes.Status404NotFound);
}
