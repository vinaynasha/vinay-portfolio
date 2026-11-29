using System.Security.Cryptography;
using System.Text;
using Microsoft.AspNetCore.WebUtilities;
namespace Portfolio.Api.Services;
public sealed class ContactChallenge {
    private readonly byte[] key;
    public ContactChallenge(IConfiguration configuration, IHostEnvironment environment) {
        var secret=configuration["Contact:SigningKey"];
        if (string.IsNullOrWhiteSpace(secret) || secret.Length<32) {
            if(!environment.IsDevelopment()) throw new InvalidOperationException("Set Contact__SigningKey to at least 32 random characters.");
            key=RandomNumberGenerator.GetBytes(32);
        } else key=Encoding.UTF8.GetBytes(secret);
    }
    public string Issue() {
        var data=$"{DateTimeOffset.UtcNow.ToUnixTimeSeconds()}.{WebEncoders.Base64UrlEncode(RandomNumberGenerator.GetBytes(24))}";
        return data+"."+WebEncoders.Base64UrlEncode(HMACSHA256.HashData(key,Encoding.UTF8.GetBytes(data)));
    }
    public bool Verify(string? token, out string nonce) {
        nonce="";
        if(string.IsNullOrWhiteSpace(token))return false;
        var parts=token.Split('.');
        if(parts.Length!=3 || !long.TryParse(parts[0],out var issued) || parts[1].Length!=32)return false;
        var age=DateTimeOffset.UtcNow.ToUnixTimeSeconds()-issued;
        if(age<2 || age>7200)return false;
        try {
            var signature=WebEncoders.Base64UrlDecode(parts[2]);
            var expected=HMACSHA256.HashData(key,Encoding.UTF8.GetBytes(parts[0]+"."+parts[1]));
            if(!CryptographicOperations.FixedTimeEquals(signature,expected))return false;
        } catch(FormatException){return false;}
        nonce=Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(token)));
        return true;
    }
}
