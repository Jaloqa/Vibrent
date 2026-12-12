using FluentValidation;
using Vibrent.Api.Common.Pagination;

namespace Vibrent.Api.Features.Blocks.ListBlocks;

internal sealed class ListBlocksValidator : AbstractValidator<ListBlocksQuery>
{
    public ListBlocksValidator() => this.ValidatePaging();
}
