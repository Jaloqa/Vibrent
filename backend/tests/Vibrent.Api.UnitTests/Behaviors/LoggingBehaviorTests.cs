using Microsoft.Extensions.Logging;
using Shouldly;
using Vibrent.Api.Behaviors;
using Vibrent.Domain.Common;
using Vibrent.Domain.Events;

namespace Vibrent.Api.UnitTests.Behaviors;

public sealed class LoggingBehaviorTests
{
    private readonly ListLogger<LoggingBehavior<SecretCommand, Result>> _logger = new();

    [Fact]
    public async Task Should_LogDebugWithRequestName_When_RequestSucceeds()
    {
        var behavior = new LoggingBehavior<SecretCommand, Result>(_logger, TimeProvider.System);

        var response = await behavior.Handle(new SecretCommand("Sup3r-secret"), _ => Task.FromResult(Result.Success()), CancellationToken.None);

        response.IsSuccess.ShouldBeTrue();
        var entry = _logger.Entries.ShouldHaveSingleItem();
        entry.Level.ShouldBe(LogLevel.Debug);
        entry.Message.ShouldStartWith("Handled SecretCommand in ");
    }

    [Fact]
    public async Task Should_LogInformationWithErrorCode_When_ResultFails()
    {
        var behavior = new LoggingBehavior<SecretCommand, Result>(_logger, TimeProvider.System);

        await behavior.Handle(new SecretCommand("Sup3r-secret"), _ => Task.FromResult<Result>(EventErrors.NoFreeSeats), CancellationToken.None);

        var entry = _logger.Entries.ShouldHaveSingleItem();
        entry.Level.ShouldBe(LogLevel.Information);
        entry.Message.ShouldStartWith("SecretCommand failed with Event.NoFreeSeats in ");
    }

    [Fact]
    public async Task Should_NeverLogRequestContent_When_RequestIsHandled()
    {
        var behavior = new LoggingBehavior<SecretCommand, Result>(_logger, TimeProvider.System);

        await behavior.Handle(new SecretCommand("Sup3r-secret"), _ => Task.FromResult<Result>(EventErrors.NoFreeSeats), CancellationToken.None);

        _logger.Entries.ShouldAllBe(entry => !entry.Message.Contains("Sup3r-secret"));
    }

    public sealed record SecretCommand(string Password);
}
