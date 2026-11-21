. (Join-Path $PSScriptRoot 'java-env.ps1')
$frontendPath = Join-Path $projectRoot 'frontend'
if (-not (Test-Path (Join-Path $frontendPath 'node_modules'))) { throw 'Execute npm.cmd ci na pasta frontend antes de iniciar.' }
$siteUrl = 'http://127.0.0.1:5174'
$apiUrl = 'http://127.0.0.1:8080/api/health'
$apiProcess = $null
$locationChanged = $false

function Test-LeonidaApi {
    try {
        $health = Invoke-RestMethod $apiUrl -TimeoutSec 2
        return ($health.status -eq 'ok' -and $health.service -eq 'leonida-java' -and $health.version -ge 2 -and $health.communityVersion -eq 1)
    } catch { return $false }
}

try {
    $existingSite = Invoke-WebRequest $siteUrl -UseBasicParsing -TimeoutSec 2
} catch { $existingSite = $null }
if ($existingSite) {
    if ($existingSite.Content -match '<title>Leonida' -and (Test-LeonidaApi)) {
        Write-Host "O Leonida ja esta em execucao. Abra: $siteUrl"
        return
    }
    if ($existingSite.Content -match '<title>Leonida') {
        throw 'O site Leonida ja esta aberto na porta 5174, mas a API esta ausente ou sem a comunidade. Reinicie somente a API Java em outro terminal: powershell -ExecutionPolicy Bypass -File scripts/backend.ps1'
    }
    throw 'A porta 5174 ja esta ocupada. Verifique o servidor existente antes de iniciar o Leonida.'
}

try {
    if (Test-LeonidaApi) {
        Write-Host 'API Leonida ja ativa na porta 8080; reutilizando o servidor existente.'
    } else {
        try { $previousHealth = Invoke-RestMethod $apiUrl -TimeoutSec 2 } catch { $previousHealth = $null }
        if ($previousHealth -and $previousHealth.service -eq 'leonida-java') {
            throw 'Uma API Leonida antiga esta na porta 8080. Encerre o Java no terminal anterior e execute npm.cmd run dev novamente para carregar a versao atual.'
        }
        Build-Backend
        $apiOutput = Join-Path $projectRoot 'backend/build/api-output.log'
        $apiError = Join-Path $projectRoot 'backend/build/api-error.log'
        $apiProcess = Start-Process -FilePath $javaRunner -ArgumentList @('-cp', ('"' + $backendClasspath + '"'), 'br.edu.leonida.Main') -WorkingDirectory $projectRoot -PassThru -WindowStyle Hidden -RedirectStandardOutput $apiOutput -RedirectStandardError $apiError
        $ready = $false
        for ($attempt = 0; $attempt -lt 30; $attempt++) {
            if ($apiProcess.HasExited) {
                $details = Get-Content -LiteralPath $apiError -Raw -ErrorAction SilentlyContinue
                throw "A API Java nao iniciou. Detalhes: $details"
            }
            if (Test-LeonidaApi) { $ready = $true; break }
            Start-Sleep -Milliseconds 200
        }
        if (-not $ready) { throw "A API nao respondeu em tempo. Consulte $apiError" }
    }
    Push-Location $frontendPath
    $locationChanged = $true
    Write-Host "Site: $siteUrl | API Java: $apiUrl"
    Write-Host 'Mantenha este terminal aberto enquanto estiver usando o site. Encerre com Ctrl+C.'
    & npm.cmd run dev
    if ($LASTEXITCODE -ne 0) { throw 'O frontend encerrou com erro. Confira a mensagem do Vite acima.' }
} finally {
    if ($locationChanged) { Pop-Location }
    if ($null -ne $apiProcess -and -not $apiProcess.HasExited) { Stop-Process -Id $apiProcess.Id }
}
