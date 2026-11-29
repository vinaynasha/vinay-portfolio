using System.Reflection;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Npgsql;
using Portfolio.Api.Models;
namespace Portfolio.Api.Data;
public static class Database {
    public static string ConnectionString(IConfiguration config) {
        var value=config.GetConnectionString("Portfolio")??config["DATABASE_URL"];
        if(string.IsNullOrWhiteSpace(value))throw new InvalidOperationException("Set DATABASE_URL or ConnectionStrings__Portfolio.");
        if(value.StartsWith("postgres://") || value.StartsWith("postgresql://")){
            var uri=new Uri(value);var auth=uri.UserInfo.Split(':',2);
            var cs=new NpgsqlConnectionStringBuilder{Host=uri.Host,Port=uri.IsDefaultPort?5432:uri.Port,Database=uri.AbsolutePath.TrimStart('/'),Username=Uri.UnescapeDataString(auth[0]),Password=auth.Length>1?Uri.UnescapeDataString(auth[1]):"",SslMode=uri.Host is "localhost" or "127.0.0.1" or "db"?SslMode.Disable:SslMode.Require,GssEncryptionMode=GssEncryptionMode.Disable,MaxPoolSize=5,Timeout=15,CommandTimeout=15};
            return cs.ConnectionString;
        }
        return new NpgsqlConnectionStringBuilder(value){GssEncryptionMode=GssEncryptionMode.Disable,MaxPoolSize=5,Timeout=15,CommandTimeout=15}.ConnectionString;
    }
    public static async Task Migrate(NpgsqlDataSource data,CancellationToken ct=default){
        await using var conn=await data.OpenConnectionAsync(ct);await using var tx=await conn.BeginTransactionAsync(ct);
        await using(var cmd=new NpgsqlCommand("SELECT pg_advisory_xact_lock(761238144)",conn,tx))await cmd.ExecuteNonQueryAsync(ct);
        await using(var cmd=new NpgsqlCommand("CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())",conn,tx))await cmd.ExecuteNonQueryAsync(ct);
        var assembly=Assembly.GetExecutingAssembly();
        foreach(var name in assembly.GetManifestResourceNames().Where(n=>n.EndsWith(".sql",StringComparison.Ordinal)).OrderBy(n=>n)){
            await using var exists=new NpgsqlCommand("SELECT EXISTS(SELECT 1 FROM schema_migrations WHERE name=$1)",conn,tx);exists.Parameters.AddWithValue(name);
            if((bool)(await exists.ExecuteScalarAsync(ct))!)continue;
            using var reader=new StreamReader(assembly.GetManifestResourceStream(name)!);
            await using(var migration=new NpgsqlCommand(await reader.ReadToEndAsync(ct),conn,tx))await migration.ExecuteNonQueryAsync(ct);
            await using var record=new NpgsqlCommand("INSERT INTO schema_migrations(name) VALUES($1)",conn,tx);record.Parameters.AddWithValue(name);await record.ExecuteNonQueryAsync(ct);
        }
        await tx.CommitAsync(ct);
    }
    public static async Task<string> Save(NpgsqlDataSource data,EnquiryRequest request,string tokenHash,CancellationToken ct){
        var hash=Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(JsonSerializer.Serialize(new {request.Name,request.Email,request.Phone,request.Company,request.Service,request.Description,request.Consent}))));
        await using var command=data.CreateCommand("""
            INSERT INTO enquiries (id,token_hash,payload_hash,name,email,phone,company,service,description)
            VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) ON CONFLICT DO NOTHING RETURNING id
            """);
        command.Parameters.AddWithValue(request.RequestId);command.Parameters.AddWithValue(tokenHash);command.Parameters.AddWithValue(hash);command.Parameters.AddWithValue(request.Name);command.Parameters.AddWithValue(request.Email);command.Parameters.AddWithValue((object?)request.Phone??DBNull.Value);command.Parameters.AddWithValue((object?)request.Company??DBNull.Value);command.Parameters.AddWithValue(request.Service);command.Parameters.AddWithValue(request.Description);
        if(await command.ExecuteScalarAsync(ct) is Guid id)return id.ToString();
        await using var existing=data.CreateCommand("SELECT id FROM enquiries WHERE id=$1 AND payload_hash=$2");existing.Parameters.AddWithValue(request.RequestId);existing.Parameters.AddWithValue(hash);
        if(await existing.ExecuteScalarAsync(ct) is Guid previous)return previous.ToString();
        throw new InvalidOperationException("Duplicate verification or changed idempotent request.");
    }
}
