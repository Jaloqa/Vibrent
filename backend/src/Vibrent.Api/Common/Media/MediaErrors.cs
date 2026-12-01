using Vibrent.Domain.Common;

namespace Vibrent.Api.Common.Media;

internal static class MediaErrors
{
    public static readonly Error UnsupportedImage =
        Error.Validation("Media.UnsupportedImage", "Only JPEG, PNG and WebP images are supported.");

    public static readonly Error NotFound =
        Error.NotFound("Media.NotFound", "The file was not found.");
}
