$ErrorActionPreference = 'Stop'
$candidates = @()
if ($env:JAVA_HOME) { $candidates += Join-Path $env:JAVA_HOME 'bin' }
foreach ($root in @("$env:ProgramFiles/Java", "$env:ProgramFiles/Eclipse Adoptium", "$env:ProgramFiles/Microsoft")) {
    if (Test-Path -LiteralPath $root) {
        $candidates += Get-ChildItem -LiteralPath $root -Directory | Where-Object Name -Match 'jdk' | Sort-Object Name -Descending | ForEach-Object { Join-Path $_.FullName 'bin' }
    }
}
$javaBin = $candidates | Where-Object { (Test-Path -LiteralPath (Join-Path $_ 'javac.exe')) -and (Test-Path -LiteralPath (Join-Path $_ 'java.exe')) } | Select-Object -First 1
if (-not $javaBin) { throw 'JDK 21 ou superior não encontrado. Instale um JDK e configure JAVA_HOME.' }
$javaCompiler = Join-Path $javaBin 'javac.exe'
$javaRunner = Join-Path $javaBin 'java.exe'
$projectRoot = Split-Path -Parent $PSScriptRoot
$classes = Join-Path $projectRoot 'backend/build/classes'
$backendClasspath = $classes + [IO.Path]::PathSeparator + (Join-Path $projectRoot 'backend/lib/*')

function Build-Backend {
    New-Item -ItemType Directory -Force $classes | Out-Null
    $sources = @(Get-ChildItem (Join-Path $projectRoot 'backend/src/main/java') -Filter '*.java' -Recurse | ForEach-Object FullName)
    & $javaCompiler --release 21 -encoding UTF-8 -d $classes @sources
    if ($LASTEXITCODE -ne 0) { throw 'Falha ao compilar o backend.' }
    Copy-Item -Path (Join-Path $projectRoot 'backend/src/main/resources/*') -Destination $classes -Recurse -Force
}
