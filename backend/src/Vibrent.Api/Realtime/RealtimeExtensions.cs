using Vibrent.Api.Common;

namespace Vibrent.Api.Realtime;

internal static class RealtimeExtensions
{
    public static IEndpointRouteBuilder MapRealtime(this IEndpointRouteBuilder routes)
    {
        routes.MapHub<RealtimeHub>(RealtimeHub.Path).RequireAuthorization(AuthorizationPolicies.User);

        return routes;
    }
}
