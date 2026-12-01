using System.Diagnostics.CodeAnalysis;
using System.Text.RegularExpressions;
using Vibrent.Infrastructure.Storage;

namespace Vibrent.Api.Common.Media;

internal static partial class MediaPaths
{
    public const string AvatarsFolder = "avatars";

    public const string EventsFolder = "events";

    private const string UrlPrefix = "/media/";

    public static string NewKey(string folder, ImageFormat format) =>
        $"{folder}/{Guid.CreateVersion7():N}.{format.Extension}";

    public static string ToUrl(string key) => UrlPrefix + key;

    public static bool IsValidKey(string key) => KeyPattern().IsMatch(key);

    public static bool TryGetKey(string? url, [NotNullWhen(true)] out string? key)
    {
        key = url is not null && url.StartsWith(UrlPrefix, StringComparison.Ordinal) ? url[UrlPrefix.Length..] : null;
        if (key is not null && IsValidKey(key))
        {
            return true;
        }

        key = null;
        return false;
    }

    public static async Task DeleteStoredAsync(this IFileStorage storage, string? url, CancellationToken cancellationToken)
    {
        if (TryGetKey(url, out var key))
        {
            await storage.DeleteAsync(key, cancellationToken);
        }
    }

    [GeneratedRegex("^(avatars|events)/[0-9a-f]{32}\\.(jpg|png|webp)$")]
    private static partial Regex KeyPattern();
}
