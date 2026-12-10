using Shouldly;
using Vibrent.Api.Features.Users.UpdateProfile;

namespace Vibrent.Api.UnitTests.Features.Users;

public sealed class UpdateProfileValidatorTests
{
    private readonly UpdateProfileValidator _validator = new();

    [Fact]
    public void Should_Pass_When_OptionalFieldsAreMissing()
    {
        _validator.Validate(new UpdateProfileCommand(Guid.CreateVersion7(), "Ola", null, null)).IsValid.ShouldBeTrue();
    }

    [Fact]
    public void Should_Pass_When_FieldsAreExactlyAtLimit()
    {
        var command = new UpdateProfileCommand(Guid.CreateVersion7(), new string('n', 50), new string('b', 500), new string('c', 100));

        _validator.Validate(command).IsValid.ShouldBeTrue();
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    public void Should_Fail_When_DisplayNameIsBlank(string displayName)
    {
        var result = _validator.Validate(new UpdateProfileCommand(Guid.CreateVersion7(), displayName, null, null));

        result.Errors.ShouldContain(error => error.PropertyName == nameof(UpdateProfileCommand.DisplayName));
    }

    [Theory]
    [InlineData(51, 0, 0, nameof(UpdateProfileCommand.DisplayName))]
    [InlineData(5, 501, 0, nameof(UpdateProfileCommand.Bio))]
    [InlineData(5, 0, 101, nameof(UpdateProfileCommand.City))]
    public void Should_Fail_When_FieldIsTooLong(int displayNameLength, int bioLength, int cityLength, string property)
    {
        var command = new UpdateProfileCommand(
            Guid.CreateVersion7(),
            new string('n', displayNameLength),
            new string('b', bioLength),
            new string('c', cityLength));

        _validator.Validate(command).Errors.ShouldContain(error => error.PropertyName == property);
    }
}
