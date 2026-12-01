using Shouldly;
using Vibrent.Api.Common;

namespace Vibrent.Api.UnitTests.Common;

public sealed class CorrelationIdTests
{
    [Theory]
    [InlineData("9f1c2b7e-4d3a-4b8e-9c1f-2a7d6e5b4c3d")]
    [InlineData("frontend:checkout.42_retry")]
    public void Should_KeepIncomingValue_When_ItIsSafe(string incoming)
    {
        CorrelationId.Resolve(incoming).ShouldBe(incoming);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("has spaces")]
    [InlineData("abc\r\nX-Injected: 1")]
    [InlineData("first,second")]
    public void Should_GenerateNewValue_When_IncomingValueIsMissingOrUnsafe(string? incoming)
    {
        var resolved = CorrelationId.Resolve(incoming);

        resolved.ShouldNotBe(incoming);
        resolved.ShouldMatch("^[0-9a-f]{32}$");
    }

    [Fact]
    public void Should_GenerateNewValue_When_IncomingValueIsLongerThan64Characters()
    {
        var incoming = new string('a', 65);

        CorrelationId.Resolve(incoming).ShouldNotBe(incoming);
    }
}
