using Shouldly;
using Vibrent.Api.Common.Media;

namespace Vibrent.Api.UnitTests.Common.Media;

public sealed class MediaPathsTests
{
    [Fact]
    public void Should_RoundTripKeyThroughUrl_When_KeyIsNew()
    {
        var key = MediaPaths.NewKey(MediaPaths.AvatarsFolder, ImageFormat.Png);

        MediaPaths.TryGetKey(MediaPaths.ToUrl(key), out var parsed).ShouldBeTrue();

        parsed.ShouldBe(key);
        key.ShouldStartWith("avatars/");
        key.ShouldEndWith(".png");
    }

    [Theory]
    [InlineData(null)]
    [InlineData("https://example.com/avatar.png")]
    [InlineData("/media/../appsettings.json")]
    [InlineData("/media/avatars/not-a-guid.png")]
    [InlineData("/media/other/0123456789abcdef0123456789abcdef.png")]
    [InlineData("/media/events/0123456789abcdef0123456789abcdef.svg")]
    public void Should_RejectUrl_When_ItIsNotStoredMedia(string? url)
    {
        MediaPaths.TryGetKey(url, out var key).ShouldBeFalse();

        key.ShouldBeNull();
    }
}
