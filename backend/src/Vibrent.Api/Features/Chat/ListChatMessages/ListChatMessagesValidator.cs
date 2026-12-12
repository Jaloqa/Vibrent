using FluentValidation;

namespace Vibrent.Api.Features.Chat.ListChatMessages;

internal sealed class ListChatMessagesValidator : AbstractValidator<ListChatMessagesQuery>
{
    public ListChatMessagesValidator()
    {
        RuleFor(query => query.Limit).InclusiveBetween(1, ListChatMessagesQuery.MaxLimit);
        RuleFor(query => query.Cursor)
            .Must(cursor => cursor is null || ChatCursor.TryDecode(cursor, out _))
            .WithMessage("The cursor is invalid.");
    }
}
