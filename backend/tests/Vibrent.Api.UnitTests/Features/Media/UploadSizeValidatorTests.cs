using Shouldly;
using Vibrent.Api.Common.Media;
using Vibrent.Api.Features.Events.ChangeEventImage;
using Vibrent.Api.Features.Users.ChangeAvatar;

namespace Vibrent.Api.UnitTests.Features.Media;

public sealed class UploadSizeValidatorTests
{
    private readonly ChangeAvatarValidator _avatarValidator = new();

    private readonly ChangeEventImageValidator _eventImageValidator = new();

    [Theory]
    [InlineData(1L)]
    [InlineData(ImageFormat.MaxBytes)]
    public void Should_Pass_When_UploadSizeIsWithinLimit(long length)
    {
        _avatarValidator.Validate(new ChangeAvatarCommand(Guid.CreateVersion7(), Stream.Null, length)).IsValid.ShouldBeTrue();
        _eventImageValidator.Validate(new ChangeEventImageCommand(Guid.CreateVersion7(), Guid.CreateVersion7(), Stream.Null, length))
            .IsValid.ShouldBeTrue();
    }

    [Theory]
    [InlineData(0L)]
    [InlineData(-1L)]
    [InlineData(ImageFormat.MaxBytes + 1)]
    public void Should_Fail_When_UploadIsEmptyOrLargerThanFiveMegabytes(long length)
    {
        _avatarValidator.Validate(new ChangeAvatarCommand(Guid.CreateVersion7(), Stream.Null, length)).IsValid.ShouldBeFalse();
        _eventImageValidator.Validate(new ChangeEventImageCommand(Guid.CreateVersion7(), Guid.CreateVersion7(), Stream.Null, length))
            .IsValid.ShouldBeFalse();
    }
}
