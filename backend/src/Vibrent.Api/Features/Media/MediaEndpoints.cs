using Vibrent.Api.Features.Media.GetMedia;

namespace Vibrent.Api.Features.Media;

internal static class MediaEndpoints
{
    public static IEndpointRouteBuilder MapMediaEndpoints(this IEndpointRouteBuilder routes)
    {
        var group = routes.MapGroup("/media").WithTags("Media");

        group.MapGetMedia();

        return routes;
    }
}
