using FluentValidation;
using Vibrent.Api.Common.Pagination;

namespace Vibrent.Api.Features.Ratings.ListUserRatings;

internal sealed class ListUserRatingsValidator : AbstractValidator<ListUserRatingsQuery>
{
    public ListUserRatingsValidator() => this.ValidatePaging();
}
