using MediatR;
using Microsoft.EntityFrameworkCore;
using Vibrent.Domain.Common;
using Vibrent.Domain.Events;
using Vibrent.Domain.Reports;
using Vibrent.Domain.Users;
using Vibrent.Infrastructure.Persistence;

namespace Vibrent.Api.Features.Reports.CreateReport;

internal sealed class CreateReportHandler(AppDbContext dbContext, TimeProvider timeProvider)
    : IRequestHandler<CreateReportCommand, Result<CreateReportResponse>>
{
    public async Task<Result<CreateReportResponse>> Handle(CreateReportCommand command, CancellationToken cancellationToken)
    {
        var now = timeProvider.GetUtcNow();
        var details = string.IsNullOrWhiteSpace(command.Details) ? null : command.Details.Trim();

        Result<Report> report;
        if (command.TargetUserId is { } userId)
        {
            if (!await dbContext.Users.AnyAsync(user => user.Id == userId, cancellationToken))
            {
                return UserErrors.NotFound;
            }

            report = Report.AgainstUser(command.ReporterId, userId, command.Reason, details, now);
        }
        else
        {
            var eventId = command.TargetEventId!.Value;
            var organizerId = await dbContext.Events
                .Where(@event => @event.Id == eventId)
                .Select(@event => (Guid?)@event.OrganizerId)
                .SingleOrDefaultAsync(cancellationToken);
            if (organizerId is null)
            {
                return EventErrors.NotFound;
            }

            report = Report.AgainstEvent(command.ReporterId, eventId, organizerId.Value, command.Reason, details, now);
        }

        if (report.IsFailure)
        {
            return report.Error!;
        }

        var alreadyOpen = await dbContext.Reports.AnyAsync(
            existing => existing.ReporterId == command.ReporterId
                && existing.Status == ReportStatus.Open
                && existing.TargetUserId == command.TargetUserId
                && existing.TargetEventId == command.TargetEventId,
            cancellationToken);
        if (alreadyOpen)
        {
            return ReportErrors.AlreadyReported;
        }

        dbContext.Reports.Add(report.Value);
        await dbContext.SaveChangesAsync(cancellationToken);

        return new CreateReportResponse(report.Value.Id);
    }
}
