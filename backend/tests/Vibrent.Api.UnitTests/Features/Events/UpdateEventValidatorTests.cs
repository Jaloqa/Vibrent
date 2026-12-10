using Shouldly;
using Vibrent.Api.Features.Events.UpdateEvent;

namespace Vibrent.Api.UnitTests.Features.Events;

public sealed class UpdateEventValidatorTests
{
    private static readonly DateTimeOffset Now = new(2026, 11, 19, 12, 0, 0, TimeSpan.Zero);

    private readonly UpdateEventValidator _validator = new(new FixedTimeProvider(Now));

    [Fact]
    public void Should_Pass_When_CommandIsValid()
    {
        _validator.Validate(ValidCommand()).IsValid.ShouldBeTrue();
    }

    [Fact]
    public void Should_Fail_When_EventIsMovedToThePast()
    {
        var result = _validator.Validate(ValidCommand() with { StartsAt = Now.AddMinutes(-1) });

        result.Errors.ShouldContain(error => error.PropertyName == nameof(UpdateEventCommand.StartsAt));
    }

    [Fact]
    public void Should_Fail_When_CategoryIsEmpty()
    {
        var result = _validator.Validate(ValidCommand() with { CategoryId = Guid.Empty });

        result.Errors.ShouldContain(error => error.PropertyName == nameof(UpdateEventCommand.CategoryId));
    }

    [Theory]
    [InlineData(101, 10, 10)]
    [InlineData(10, 2001, 10)]
    [InlineData(10, 10, 201)]
    public void Should_Fail_When_TextIsTooLong(int titleLength, int descriptionLength, int addressLength)
    {
        var result = _validator.Validate(ValidCommand() with
        {
            Title = new string('t', titleLength),
            Description = new string('d', descriptionLength),
            Address = new string('a', addressLength),
        });

        result.IsValid.ShouldBeFalse();
    }

    [Theory]
    [InlineData(100, 2000, 200)]
    public void Should_Pass_When_TextIsExactlyAtLimit(int titleLength, int descriptionLength, int addressLength)
    {
        var result = _validator.Validate(ValidCommand() with
        {
            Title = new string('t', titleLength),
            Description = new string('d', descriptionLength),
            Address = new string('a', addressLength),
        });

        result.IsValid.ShouldBeTrue();
    }

    [Theory]
    [InlineData(0)]
    [InlineData(-5)]
    [InlineData(1001)]
    public void Should_Fail_When_CapacityIsOutOfRange(int capacity)
    {
        var result = _validator.Validate(ValidCommand() with { Capacity = capacity });

        result.Errors.ShouldContain(error => error.PropertyName == nameof(UpdateEventCommand.Capacity));
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    public void Should_Fail_When_DescriptionIsBlank(string description)
    {
        var result = _validator.Validate(ValidCommand() with { Description = description });

        result.Errors.ShouldContain(error => error.PropertyName == nameof(UpdateEventCommand.Description));
    }

    private static UpdateEventCommand ValidCommand() => new(
        Guid.CreateVersion7(),
        Guid.CreateVersion7(),
        Guid.CreateVersion7(),
        "Board games night",
        "Bring your favourite game.",
        Now.AddDays(1),
        "Opole, Rynek 1",
        50.6683,
        17.9231,
        10);
}
