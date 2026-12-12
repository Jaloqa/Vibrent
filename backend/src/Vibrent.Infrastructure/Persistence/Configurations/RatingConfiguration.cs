using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Vibrent.Domain.Events;
using Vibrent.Domain.Ratings;
using Vibrent.Domain.Users;

namespace Vibrent.Infrastructure.Persistence.Configurations;

internal sealed class RatingConfiguration : IEntityTypeConfiguration<Rating>
{
    public void Configure(EntityTypeBuilder<Rating> builder)
    {
        builder.ToTable("Ratings", table =>
        {
            table.HasCheckConstraint("CK_Ratings_Score", $"\"Score\" BETWEEN {Rating.MinScore} AND {Rating.MaxScore}");
            table.HasCheckConstraint("CK_Ratings_NotSelf", "\"RaterId\" <> \"RatedUserId\"");
        });
        builder.HasKey(rating => rating.Id);

        builder.Property(rating => rating.Comment).HasMaxLength(500);

        builder.HasOne<Event>().WithMany().HasForeignKey(rating => rating.EventId).OnDelete(DeleteBehavior.Cascade);
        builder.HasOne<User>().WithMany().HasForeignKey(rating => rating.RaterId).OnDelete(DeleteBehavior.Cascade);
        builder.HasOne<User>().WithMany().HasForeignKey(rating => rating.RatedUserId).OnDelete(DeleteBehavior.Cascade);

        builder.HasIndex(rating => new { rating.EventId, rating.RaterId, rating.RatedUserId }).IsUnique();
        builder.HasIndex(rating => new { rating.RatedUserId, rating.CreatedAt });
    }
}
