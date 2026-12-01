using System.Net;
using Amazon.Runtime;
using Amazon.S3;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;

namespace Vibrent.Infrastructure.Storage;

public static class StorageExtensions
{
    private const int BucketCreationAttempts = 15;

    private static readonly TimeSpan BucketCreationRetryDelay = TimeSpan.FromSeconds(2);

    public static async Task EnsureStorageBucketAsync(this IServiceProvider services, CancellationToken cancellationToken = default)
    {
        var s3 = services.GetRequiredService<IAmazonS3>();
        var bucket = services.GetRequiredService<IOptions<StorageOptions>>().Value.Bucket;

        for (var attempt = 1; ; attempt++)
        {
            try
            {
                await s3.PutBucketAsync(bucket, cancellationToken);
                return;
            }
            catch (AmazonS3Exception exception) when (exception.StatusCode == HttpStatusCode.Conflict)
            {
                return;
            }
            catch (Exception exception) when (exception is AmazonServiceException or HttpRequestException && attempt < BucketCreationAttempts)
            {
                await Task.Delay(BucketCreationRetryDelay, cancellationToken);
            }
        }
    }

    internal static IServiceCollection AddFileStorage(this IServiceCollection services)
    {
        services.AddOptions<StorageOptions>()
            .BindConfiguration(StorageOptions.SectionName)
            .ValidateDataAnnotations()
            .ValidateOnStart();

        services.AddSingleton<IAmazonS3>(serviceProvider =>
        {
            var storage = serviceProvider.GetRequiredService<IOptions<StorageOptions>>().Value;
            var config = new AmazonS3Config
            {
                ServiceURL = storage.ServiceUrl,
                ForcePathStyle = true,
                AuthenticationRegion = "us-east-1",
                RequestChecksumCalculation = RequestChecksumCalculation.WHEN_REQUIRED,
                ResponseChecksumValidation = ResponseChecksumValidation.WHEN_REQUIRED,
            };

            return new AmazonS3Client(new BasicAWSCredentials(storage.AccessKey, storage.SecretKey), config);
        });
        services.AddSingleton<IFileStorage, S3FileStorage>();

        return services;
    }
}
