using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Vibrent.Domain.Chat;
using Vibrent.Domain.Events;
using Vibrent.Domain.Users;

namespace Vibrent.Infrastructure.Persistence.Configurations;

internal sealed class ChatMessageConfiguration : IEntityTypeConfiguration<ChatMessage>
{
    public void Configure(EntityTypeBuilder<ChatMessage> builder)
    {
        builder.ToTable("ChatMessages", table =>
            table.HasCheckConstraint("CK_ChatMessages_TextNotBlank", "btrim(\"Text\") <> ''"));
        builder.HasKey(message => message.Id);

        builder.Property(message => message.Text).HasMaxLength(ChatMessage.MaxLength);

        builder.HasOne<Event>().WithMany().HasForeignKey(message => message.EventId).OnDelete(DeleteBehavior.Cascade);
        builder.HasOne<User>().WithMany().HasForeignKey(message => message.SenderId).OnDelete(DeleteBehavior.Cascade);

        builder.HasIndex(message => new { message.EventId, message.SentAt, message.Id });
    }
}
