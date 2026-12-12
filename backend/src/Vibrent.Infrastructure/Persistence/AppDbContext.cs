using Microsoft.EntityFrameworkCore;
using Vibrent.Domain.Applications;
using Vibrent.Domain.Categories;
using Vibrent.Domain.Chat;
using Vibrent.Domain.Events;
using Vibrent.Domain.Notifications;
using Vibrent.Domain.Ratings;
using Vibrent.Domain.Reports;
using Vibrent.Domain.Swipes;
using Vibrent.Domain.Users;

namespace Vibrent.Infrastructure.Persistence;

public sealed class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<User> Users => Set<User>();

    public DbSet<Category> Categories => Set<Category>();

    public DbSet<Event> Events => Set<Event>();

    public DbSet<Swipe> Swipes => Set<Swipe>();

    public DbSet<EventApplication> Applications => Set<EventApplication>();

    public DbSet<Report> Reports => Set<Report>();

    public DbSet<UserBlock> UserBlocks => Set<UserBlock>();

    public DbSet<Rating> Ratings => Set<Rating>();

    public DbSet<ChatMessage> ChatMessages => Set<ChatMessage>();

    public DbSet<Notification> Notifications => Set<Notification>();

    protected override void OnModelCreating(ModelBuilder modelBuilder) =>
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(AppDbContext).Assembly);
}
