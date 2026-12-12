using FluentValidation;
using Vibrent.Domain.Reports;

namespace Vibrent.Api.Features.Admin.CloseReport;

internal sealed class CloseReportValidator : AbstractValidator<CloseReportCommand>
{
    public CloseReportValidator()
    {
        RuleFor(command => command.Status)
            .Must(status => status is ReportStatus.Resolved or ReportStatus.Dismissed)
            .WithMessage("A report can be closed as Resolved or Dismissed.");
        RuleFor(command => command.Resolution).MaximumLength(1000);
    }
}
