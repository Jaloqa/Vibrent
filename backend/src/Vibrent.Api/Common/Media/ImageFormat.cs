namespace Vibrent.Api.Common.Media;

internal sealed record ImageFormat(string ContentType, string Extension)
{
    public const long MaxBytes = 5 * 1024 * 1024;

    private const int HeaderLength = 12;

    public static readonly ImageFormat Jpeg = new("image/jpeg", "jpg");

    public static readonly ImageFormat Png = new("image/png", "png");

    public static readonly ImageFormat Webp = new("image/webp", "webp");

    public static async Task<ImageFormat?> DetectAsync(Stream content, CancellationToken cancellationToken)
    {
        if (!content.CanSeek)
        {
            throw new ArgumentException("Image detection needs a seekable stream.", nameof(content));
        }

        var header = new byte[HeaderLength];
        var read = await content.ReadAtLeastAsync(header, HeaderLength, throwOnEndOfStream: false, cancellationToken);
        content.Position = 0;

        return Detect(header.AsSpan(0, read));
    }

    private static ImageFormat? Detect(ReadOnlySpan<byte> header) => header switch
    {
        [0xFF, 0xD8, 0xFF, ..] => Jpeg,
        [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, ..] => Png,
        [0x52, 0x49, 0x46, 0x46, _, _, _, _, 0x57, 0x45, 0x42, 0x50, ..] => Webp,
        _ => null,
    };
}
