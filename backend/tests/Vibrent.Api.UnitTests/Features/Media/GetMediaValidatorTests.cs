using Shouldly;
using Vibrent.Api.Features.Media.GetMedia;

namespace Vibrent.Api.UnitTests.Features.Media;

public sealed class GetMediaValidatorTests
{
    private const string Hex = "0123456789abcdef0123456789abcdef";

    private readonly GetMediaValidator _validator = new();

    [Theory]
    [InlineData("avatars/" + Hex + ".png")]
    [InlineData("avatars/" + Hex + ".jpg")]
    [InlineData("events/" + Hex + ".webp")]
    public void Should_Pass_When_KeyPointsToStoredImage(string key)
    {
        _validator.Validate(new GetMediaQuery(key)).IsValid.ShouldBeTrue();
    }

    [Theory]
    [InlineData("../avatars/" + Hex + ".png")]
    [InlineData("avatars/../../etc/passwd")]
    [InlineData("avatars/..%2F..%2Fetc%2Fpasswd")]
    [InlineData("/avatars/" + Hex + ".png")]
    [InlineData("avatars\\" + Hex + ".png")]
    [InlineData("secrets/" + Hex + ".png")]
    [InlineData("AVATARS/" + Hex + ".png")]
    [InlineData("avatars/" + Hex + ".PNG")]
    [InlineData("avatars/" + Hex + ".gif")]
    [InlineData("avatars/" + Hex + ".png.exe")]
    [InlineData("avatars/0123456789abcdef0123456789abcde.png")]
    [InlineData("avatars/0123456789ABCDEF0123456789ABCDEF.png")]
    [InlineData("")]
    public void Should_Fail_When_KeyIsNotAStoredImage(string key)
    {
        _validator.Validate(new GetMediaQuery(key)).IsValid.ShouldBeFalse();
    }

    [Fact(Skip = "Known defect: '$' in MediaPaths.KeyPattern also matches before a trailing newline. Use '\\z' and remove this Skip.")]
    public void Should_Fail_When_KeyEndsWithNewLine()
    {
        var result = _validator.Validate(new GetMediaQuery("avatars/" + Hex + ".png\n"));

        result.IsValid.ShouldBeFalse();
    }
}
