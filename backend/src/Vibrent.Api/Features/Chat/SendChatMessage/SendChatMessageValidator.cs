using FluentValidation;
using Vibrent.Domain.Chat;

namespace Vibrent.Api.Features.Chat.SendChatMessage;

internal sealed class SendChatMessageValidator : AbstractValidator<SendChatMessageCommand>
{
    public SendChatMessageValidator()
    {
        RuleFor(command => command.Text)
            .Must(text => !string.IsNullOrWhiteSpace(text))
            .WithMessage("The message cannot be empty.")
            .Must(text => text is null || text.Trim().Length <= ChatMessage.MaxLength)
            .WithMessage($"The message can be at most {ChatMessage.MaxLength} characters long.");
    }
}
