using System.Text;
using Shouldly;
using Vibrent.Api.Common.Media;

namespace Vibrent.Api.UnitTests.Common.Media;

public sealed class ImageFormatTests
{
    public static TheoryData<byte[], string> KnownImages => new()
    {
        { [0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x10], "image/jpeg" },
        { [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x00], "image/png" },
        { [.. "RIFF"u8, 0x24, 0x00, 0x00, 0x00, .. "WEBPVP8 "u8], "image/webp" },
    };

    [Theory]
    [MemberData(nameof(KnownImages))]
    public async Task Should_DetectFormatFromContent_When_HeaderIsKnown(byte[] header, string contentType)
    {
        await using var content = new MemoryStream(header);

        var format = await ImageFormat.DetectAsync(content, CancellationToken.None);

        format.ShouldNotBeNull().ContentType.ShouldBe(contentType);
        content.Position.ShouldBe(0);
    }

    [Theory]
    [InlineData("<svg xmlns=\"http://www.w3.org/2000/svg\"/>")]
    [InlineData("GIF89a")]
    [InlineData("")]
    public async Task Should_ReturnNull_When_ContentIsNotSupportedImage(string text)
    {
        await using var content = new MemoryStream(Encoding.UTF8.GetBytes(text));

        (await ImageFormat.DetectAsync(content, CancellationToken.None)).ShouldBeNull();
    }
}
