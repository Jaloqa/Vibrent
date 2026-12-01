using MediatR;
using Vibrent.Api.Common;

namespace Vibrent.Api.Features.Media.GetMedia;

internal static class GetMediaEndpoint
{
    public static RouteHandlerBuilder MapGetMedia(this IEndpointRouteBuilder routes) => routes
        .MapGet("/{**key}", async (string key, HttpResponse response, ISender sender, CancellationToken cancellationToken) =>
        {
            var result = await sender.Send(new GetMediaQuery(key), cancellationToken);
            if (result.IsFailure)
            {
                return result.Error!.ToProblem();
            }

            response.Headers.CacheControl = "public, max-age=31536000, immutable";
            response.Headers.XContentTypeOptions = "nosniff";

            return Results.Stream(result.Value.Content, result.Value.ContentType);
        })
        .WithName("GetMedia")
        .AllowAnonymous()
        .Produces(StatusCodes.Status200OK, contentType: "image/jpeg", additionalContentTypes: ["image/png", "image/webp"])
        .ProducesValidationProblem()
        .ProducesProblem(StatusCodes.Status404NotFound);
}
