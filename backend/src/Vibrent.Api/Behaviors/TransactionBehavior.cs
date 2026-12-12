using MediatR;
using Vibrent.Api.Common;
using Vibrent.Domain.Common;
using Vibrent.Infrastructure.Persistence;

namespace Vibrent.Api.Behaviors;

internal sealed class TransactionBehavior<TRequest, TResponse>(AppDbContext dbContext, AfterCommitActions afterCommit)
    : IPipelineBehavior<TRequest, TResponse>
    where TRequest : notnull
{
    public async Task<TResponse> Handle(
        TRequest request,
        RequestHandlerDelegate<TResponse> next,
        CancellationToken cancellationToken)
    {
        if (request is not ICommand || dbContext.Database.CurrentTransaction is not null)
        {
            return await next(cancellationToken);
        }

        await using var transaction = await dbContext.Database.BeginTransactionAsync(cancellationToken);

        var response = await next(cancellationToken);

        if (response is Result { IsFailure: true })
        {
            await transaction.RollbackAsync(cancellationToken);
            afterCommit.Clear();
        }
        else
        {
            await transaction.CommitAsync(cancellationToken);
            await afterCommit.RunAsync(cancellationToken);
        }

        return response;
    }
}
