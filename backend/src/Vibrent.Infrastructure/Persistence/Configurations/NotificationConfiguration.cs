using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Vibrent.Domain.Events;
using Vibrent.Domain.Notifications;
using Vibrent.Domain.Users;

namespace Vibrent.Infrastructure.Persistence.Configurations;

internal sealed class NotificationConfiguration : IEntityTypeConfiguration<Notification>
{
    public void Configure(EntityTypeBuilder<Notification> builder)
    {
        builder.ToTable("Notifications");
        builder.HasKey(notification => notification.Id);

        builder.Property(notification => notification.Type).HasConversion<string>().HasMaxLength(40);
        builder.Property(notification => notification.EmailStatus).HasConversion<string>().HasMaxLength(20);

        builder.HasOne<User>().WithMany().HasForeignKey(notification => notification.UserId).OnDelete(DeleteBehavior.Cascade);
        builder.HasOne<Event>().WithMany().HasForeignKey(notification => notification.EventId).OnDelete(DeleteBehavior.Cascade);
        builder.HasOne<User>().WithMany().HasForeignKey(notification => notification.ActorId).OnDelete(DeleteBehavior.SetNull);

        builder.HasIndex(notification => new { notification.UserId, notification.CreatedAt });
        builder.HasIndex(notification => new { notification.UserId, notification.EventId })
            .HasFilter($"\"Type\" = '{nameof(NotificationType.EventReminder)}'")
            .HasDatabaseName("IX_Notifications_OneReminderPerEvent")
            .IsUnique();
        builder.HasIndex(notification => notification.CreatedAt)
            .HasFilter($"\"EmailStatus\" = '{nameof(EmailStatus.Pending)}'")
            .HasDatabaseName("IX_Notifications_PendingEmails");
    }
}
