$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
$libraryDirectory = Join-Path $projectRoot 'backend/lib'
$driver = Join-Path $libraryDirectory 'postgresql-42.7.14.jar'
$expectedHash = '73914527305A40CCE504B0D3D90B23CAF565136912D607AE8AE7C5895512332C'
New-Item -ItemType Directory -Force $libraryDirectory | Out-Null
if (-not (Test-Path -LiteralPath $driver)) {
    Invoke-WebRequest 'https://repo.maven.apache.org/maven2/org/postgresql/postgresql/42.7.14/postgresql-42.7.14.jar' -UseBasicParsing -OutFile $driver
}
$sha = [Security.Cryptography.SHA256]::Create()
try { $actualHash = [BitConverter]::ToString($sha.ComputeHash([IO.File]::ReadAllBytes($driver))).Replace('-', '') } finally { $sha.Dispose() }
if ($actualHash -ne $expectedHash) { throw 'Driver JDBC não corresponde ao SHA-256 esperado. O arquivo não foi executado.' }
Write-Host 'Driver PostgreSQL 42.7.14 validado em backend/lib.'
