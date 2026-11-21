param([Parameter(Mandatory=$true)][string]$Snapshot)
. (Join-Path $PSScriptRoot 'java-env.ps1')
if (-not $env:JDBC_DATABASE_URL) { throw 'Configure o PostgreSQL de destino antes de importar.' }
$source = (Resolve-Path -LiteralPath $Snapshot -ErrorAction Stop).Path
Build-Backend
& $javaRunner -cp $backendClasspath br.edu.leonida.Main --import-community $source
if ($LASTEXITCODE -ne 0) { throw 'Importação não concluída. O arquivo de origem permanece intacto.' }
