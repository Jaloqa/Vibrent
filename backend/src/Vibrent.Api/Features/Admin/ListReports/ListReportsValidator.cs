using FluentValidation;
using Vibrent.Api.Common.Pagination;

namespace Vibrent.Api.Features.Admin.ListReports;

internal sealed class ListReportsValidator : AbstractValidator<ListReportsQuery>
{
    public ListReportsValidator()
    {
        this.ValidatePaging();
        RuleFor(query => query.Status).IsInEnum();
    }
}
