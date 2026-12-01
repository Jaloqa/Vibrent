using MediatR;
using Vibrent.Domain.Common;

namespace Vibrent.Api.Behaviors;

internal sealed class LoggingBehavior<TRequest, TResponse>(
    ILogger<LoggingBehavior<TRequest, TResponse>> logger,
    TimeProvider timeProvider) : IPipelineBehavior<TRequest, TResponse>
    where TRequest : notnull
{
    public async Task<TResponse> Handle(
        TRequest request,
        RequestHandlerDelegate<TResponse> next,
        CancellationToken cancellationToken)
    {
        var requestName = typeof(TRequest).Name;
        var startedAt = timeProvider.GetTimestamp();

        var response = await next(cancellationToken);

        var elapsedMilliseconds = timeProvider.GetElapsedTime(startedAt).TotalMilliseconds;
        if (response is Result { Error: { } error })
        {
            LoggingBehaviorLog.Failed(logger, requestName, error.Code, elapsedMilliseconds);
        }
        else
        {
            LoggingBehaviorLog.Handled(logger, requestName, elapsedMilliseconds);
        }

        return response;
    }
}

internal static partial class LoggingBehaviorLog
{
    [LoggerMessage(Level = LogLevel.Debug, Message = "Handled {RequestName} in {ElapsedMilliseconds:0} ms")]
    public static partial void Handled(ILogger logger, string requestName, double elapsedMilliseconds);

    [LoggerMessage(Level = LogLevel.Information, Message = "{RequestName} failed with {ErrorCode} in {ElapsedMilliseconds:0} ms")]
    public static partial void Failed(ILogger logger, string requestName, string errorCode, double elapsedMilliseconds);
}
