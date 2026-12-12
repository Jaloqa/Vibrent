using Shouldly;
using Vibrent.Domain.Chat;
using static Vibrent.Api.UnitTests.Domain.DomainFactory;

namespace Vibrent.Api.UnitTests.Domain;

public sealed class ChatMessageTests
{
    [Fact]
    public void Should_CreateMessage_When_AttendeeWrites()
    {
        var @event = CreateEvent();
        var participant = Guid.CreateVersion7();
        var now = @event.StartsAt.AddDays(-1);

        var message = ChatMessage.Send(@event, new HashSet<Guid> { @event.OrganizerId, participant }, participant, "Hej!", now);

        message.IsSuccess.ShouldBeTrue();
        message.Value.Text.ShouldBe("Hej!");
        message.Value.SentAt.ShouldBe(now);
    }

    [Fact]
    public void Should_ReturnNotParticipant_When_SenderIsNotAttendee()
    {
        var @event = CreateEvent();

        ChatMessage.Send(@event, new HashSet<Guid> { @event.OrganizerId }, Guid.CreateVersion7(), "Hej!", @event.StartsAt)
            .Error.ShouldBe(ChatErrors.NotParticipant);
    }

    [Fact]
    public void Should_ReturnEventCancelled_When_EventWasCancelled()
    {
        var @event = CreateEvent();
        @event.Cancel();

        ChatMessage.Send(@event, new HashSet<Guid> { @event.OrganizerId }, @event.OrganizerId, "Hej!", @event.StartsAt)
            .Error.ShouldBe(ChatErrors.EventCancelled);
    }

    [Fact]
    public void Should_Throw_When_TextIsBlank()
    {
        var @event = CreateEvent();

        Should.Throw<ArgumentException>(() =>
            ChatMessage.Send(@event, new HashSet<Guid> { @event.OrganizerId }, @event.OrganizerId, "  ", @event.StartsAt));
    }
}
