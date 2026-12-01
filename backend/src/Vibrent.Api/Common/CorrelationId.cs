using System.Text.RegularExpressions;

namespace Vibrent.Api.Common;

internal static partial class CorrelationId
{
    public const string HeaderName = "X-Correlation-Id";

    private static readonly object ItemKey = new();

    public static string Resolve(string? incoming) =>
        incoming is not null && SafeValue().IsMatch(incoming) ? incoming : Guid.NewGuid().ToString("N");

    public static void SetCorrelationId(this HttpContext context, string correlationId) =>
        context.Items[ItemKey] = correlationId;

    public static string? GetCorrelationId(this HttpContext context) =>
        context.Items.TryGetValue(ItemKey, out var value) ? value as string : null;

    [GeneratedRegex("^[A-Za-z0-9._:-]{1,64}$")]
    private static partial Regex SafeValue();
}
