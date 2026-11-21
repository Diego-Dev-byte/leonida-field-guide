param([Parameter(Mandatory=$true)][string]$BaseUrl)
$ErrorActionPreference = 'Stop'
$base = $BaseUrl.TrimEnd('/')
$homeResponse = Invoke-WebRequest "$base/" -UseBasicParsing -TimeoutSec 90
if ($homeResponse.StatusCode -ne 200 -or $homeResponse.Content -notmatch '<title>Leonida') { throw 'Página inicial não respondeu como Leonida.' }
$health = Invoke-RestMethod "$base/api/health" -TimeoutSec 20
if ($health.status -ne 'ok' -or $health.service -ne 'leonida-java' -or $health.storage -ne 'postgresql') { throw 'API não confirmou PostgreSQL persistente.' }
$feed = Invoke-WebRequest "$base/api/community/posts" -UseBasicParsing -TimeoutSec 20
if ($feed.StatusCode -ne 200 -or $feed.Headers['Content-Type'] -notmatch 'application/json') { throw 'Mural não respondeu JSON pelo mesmo domínio.' }
$null = ConvertFrom-Json $feed.Content
$entries = Invoke-RestMethod "$base/api/entries" -TimeoutSec 20
if ($entries.Count -ne 36) { throw 'Catálogo com proteção de spoilers inesperado.' }
Write-Host 'Publicação: HTML, API PostgreSQL, mural e catálogo passaram. Confira cadastro/login no navegador.'
