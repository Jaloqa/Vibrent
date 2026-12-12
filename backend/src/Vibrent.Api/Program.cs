using Serilog;
using Vibrent.Api.Extensions;
using Vibrent.Api.Features.Admin;
using Vibrent.Api.Features.Applications;
using Vibrent.Api.Features.Auth;
using Vibrent.Api.Features.Blocks;
using Vibrent.Api.Features.Categories;
using Vibrent.Api.Features.Chat;
using Vibrent.Api.Features.Events;
using Vibrent.Api.Features.Feed;
using Vibrent.Api.Features.Geocoding;
using Vibrent.Api.Features.Media;
using Vibrent.Api.Features.Notifications;
using Vibrent.Api.Features.Ratings;
using Vibrent.Api.Features.Reports;
using Vibrent.Api.Features.Swipes;
using Vibrent.Api.Features.Users;
using Vibrent.Api.Realtime;
using Vibrent.Infrastructure;
using Vibrent.Infrastructure.Persistence;
using Vibrent.Infrastructure.Storage;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddSerilog((services, logger) => logger
    .ReadFrom.Configuration(builder.Configuration)
    .ReadFrom.Services(services));

builder.Services.AddApi();
builder.Services.AddInfrastructure();

var app = builder.Build();

if (app.Configuration.GetValue<bool>("Database:MigrateOnStartup"))
{
    await app.Services.MigrateDatabaseAsync();
}

if (app.Configuration.GetValue<bool>("Storage:CreateBucketOnStartup"))
{
    await app.Services.EnsureStorageBucketAsync();
}

app.UseApi();

app.MapAuthEndpoints();
app.MapUsersEndpoints();
app.MapCategoriesEndpoints();
app.MapEventsEndpoints();
app.MapSwipesEndpoints();
app.MapFeedEndpoints();
app.MapApplicationsEndpoints();
app.MapBlocksEndpoints();
app.MapReportsEndpoints();
app.MapRatingsEndpoints();
app.MapChatEndpoints();
app.MapNotificationsEndpoints();
app.MapGeocodingEndpoints();
app.MapAdminEndpoints();
app.MapMediaEndpoints();
app.MapRealtime();

await app.RunAsync();
