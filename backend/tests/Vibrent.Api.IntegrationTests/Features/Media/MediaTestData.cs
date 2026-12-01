using System.Net.Http.Headers;

namespace Vibrent.Api.IntegrationTests.Features.Media;

internal static class MediaTestData
{
    public static readonly byte[] Png = [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x00, 0x00, 0x00, 0x0D, 0x49, 0x48, 0x44, 0x52];

    public static readonly byte[] Jpeg = [0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x10, 0x4A, 0x46, 0x49, 0x46, 0x00, 0x01];

    public static MultipartFormDataContent ImageForm(byte[] content, string contentType = "image/png")
    {
        var file = new ByteArrayContent(content);
        file.Headers.ContentType = new MediaTypeHeaderValue(contentType);

        return new MultipartFormDataContent { { file, "file", "upload.bin" } };
    }

    public static async Task<HttpResponseMessage> UploadAsync(this HttpClient client, string url, byte[] content, string contentType = "image/png")
    {
        using var form = ImageForm(content, contentType);
        return await client.PutAsync(url, form);
    }
}
