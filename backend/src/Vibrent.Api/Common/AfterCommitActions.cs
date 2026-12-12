namespace Vibrent.Api.Common;

internal sealed partial class AfterCommitActions(ILogger<AfterCommitActions> logger)
{
    private readonly List<Func<CancellationToken, Task>> _actions = [];

    public void Add(Func<CancellationToken, Task> action) => _actions.Add(action);

    public void Clear() => _actions.Clear();

    public async Task RunAsync(CancellationToken cancellationToken)
    {
        var actions = _actions.ToList();
        _actions.Clear();
        foreach (var action in actions)
        {
            try
            {
                await action(cancellationToken);
            }
            catch (Exception exception) when (exception is not OperationCanceledException)
            {
                ActionFailed(logger, exception);
            }
        }
    }

    [LoggerMessage(Level = LogLevel.Warning, Message = "An action after the transaction commit failed")]
    private static partial void ActionFailed(ILogger logger, Exception exception);
}
