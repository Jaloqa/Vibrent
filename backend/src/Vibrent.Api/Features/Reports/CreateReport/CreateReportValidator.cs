using FluentValidation;

namespace Vibrent.Api.Features.Reports.CreateReport;

internal sealed class CreateReportValidator : AbstractValidator<CreateReportCommand>
{
    public CreateReportValidator()
    {
        RuleFor(command => command)
            .Must(command => (command.TargetUserId is null) != (command.TargetEventId is null))
            .WithName("Target")
            .WithMessage("Report exactly one user or one event.");
        RuleFor(command => command.Reason).IsInEnum();
        RuleFor(command => command.Details).MaximumLength(1000);
    }
}
