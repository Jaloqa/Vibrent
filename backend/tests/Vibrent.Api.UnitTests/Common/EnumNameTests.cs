using Shouldly;
using Vibrent.Api.Common;
using Vibrent.Domain.Applications;

namespace Vibrent.Api.UnitTests.Common;

public sealed class EnumNameTests
{
    [Theory]
    [InlineData("Pending", ApplicationStatus.Pending)]
    [InlineData("Withdrawn", ApplicationStatus.Withdrawn)]
    public void Should_Parse_When_ValueIsEnumName(string value, ApplicationStatus expected)
    {
        EnumName<ApplicationStatus>.TryParse(value, provider: null, out var result).ShouldBeTrue();

        result.Value.ShouldBe(expected);
    }

    [Theory]
    [InlineData("1")]
    [InlineData("pending")]
    [InlineData("Pending,Accepted")]
    [InlineData("")]
    [InlineData(null)]
    public void Should_Reject_When_ValueIsNotExactEnumName(string? value)
    {
        EnumName<ApplicationStatus>.TryParse(value, provider: null, out _).ShouldBeFalse();
    }
}
