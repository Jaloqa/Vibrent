using System.Security.Claims;
using MediatR;
using Vibrent.Api.Common;
using Vibrent.Api.Common.Pagination;

namespace Vibrent.Api.Features.Notifications.ListNotifications;

internal static class ListNotificationsEndpoint
{
    public static RouteHandlerBuilder MapListNotifications(this IEndpointRouteBuilder routes) => routes
        .MapGet("/", async (
            ClaimsPrincipal principal,
            ISender sender,
            CancellationToken cancellationToken,
            int page = PaginationExtensions.DefaultPage,
            int pageSize = PaginationExtensions.DefaultPageSize) =>
            Results.Ok(await sender.Send(new ListNotificationsQuery(principal.GetUserId(), page, pageSize), cancellationToken)))
        .WithName("ListNotifications")
        .RequireAuthorization(AuthorizationPolicies.User)
        .Produces<PagedResponse<NotificationResponse>>()
        .ProducesValidationProblem()
        .ProducesProblem(StatusCodes.Status401Unauthorized);
}
