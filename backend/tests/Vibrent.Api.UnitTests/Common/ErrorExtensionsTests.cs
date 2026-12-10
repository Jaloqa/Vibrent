using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Http.HttpResults;
using Shouldly;
using Vibrent.Api.Common;
using Vibrent.Domain.Common;

namespace Vibrent.Api.UnitTests.Common;

public sealed class ErrorExtensionsTests
{
    [Theory]
    [InlineData(ErrorType.Validation, StatusCodes.Status400BadRequest)]
    [InlineData(ErrorType.Unauthorized, StatusCodes.Status401Unauthorized)]
    [InlineData(ErrorType.Forbidden, StatusCodes.Status403Forbidden)]
    [InlineData(ErrorType.NotFound, StatusCodes.Status404NotFound)]
    [InlineData(ErrorType.Conflict, StatusCodes.Status409Conflict)]
    public void Should_MapErrorTypeToStatusAndKeepCode_When_ErrorBecomesProblem(ErrorType type, int expectedStatus)
    {
        var error = new Error("Test.Code", "Test description.", type);

        var problem = error.ToProblem().ShouldBeOfType<ProblemHttpResult>();

        problem.StatusCode.ShouldBe(expectedStatus);
        problem.ProblemDetails.Title.ShouldBe("Test description.");
        problem.ProblemDetails.Extensions["code"].ShouldBe("Test.Code");
    }

    [Fact]
    public void Should_ThrowOnValueAccess_When_ResultFailed()
    {
        Result<int> result = new Error("Test.Code", "Failed.", ErrorType.Conflict);

        result.IsFailure.ShouldBeTrue();
        Should.Throw<InvalidOperationException>(() => result.Value);
    }

    [Fact]
    public void Should_ExposeValue_When_ResultSucceeded()
    {
        Result<int> result = 42;

        result.IsSuccess.ShouldBeTrue();
        result.Error.ShouldBeNull();
        result.Value.ShouldBe(42);
    }
}
