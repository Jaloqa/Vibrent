using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Vibrent.Infrastructure.Authentication;
using Vibrent.Infrastructure.Email;
using Vibrent.Infrastructure.Geocoding;
using Vibrent.Infrastructure.Persistence;
using Vibrent.Infrastructure.Storage;

namespace Vibrent.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(this IServiceCollection services)
    {
        services.TryAddSingleton(TimeProvider.System);

        services.AddDbContext<AppDbContext>((serviceProvider, options) =>
        {
            var connectionString = serviceProvider.GetRequiredService<IConfiguration>().GetConnectionString("Default")
                ?? throw new InvalidOperationException("Connection string 'Default' is not configured.");

            options.UseNpgsql(connectionString);
        });

        services.AddJwtAuthentication();
        services.AddFileStorage();
        services.AddEmail();
        services.AddGeocoding();

        return services;
    }
}
