using FluentValidation;
using Vibrent.Api.Common.Pagination;

namespace Vibrent.Api.Features.Admin.ListEvents;

internal sealed class ListEventsValidator : AbstractValidator<ListEventsQuery>
{
    public ListEventsValidator()
    {
        this.ValidatePaging();
        RuleFor(query => query.Search).MaximumLength(100);
    }
}
