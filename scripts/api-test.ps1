$ErrorActionPreference = 'Stop'
$base = 'http://127.0.0.1:8080'
$checks = 0
function Assert-Result($condition, $message) {
    if (-not $condition) { throw $message }
    $script:checks++
}
$health = Invoke-RestMethod "$base/api/health"
Assert-Result ($health.status -eq 'ok') 'Health check'
$entries = Invoke-RestMethod "$base/api/entries"
Assert-Result ($entries.Count -eq 36) 'Spoilers protegidos na API'
$all = Invoke-RestMethod "$base/api/entries?spoilers=true"
Assert-Result ($all.Count -eq 37) 'Catalogo completo'
$query = [uri]::EscapeDataString('LUCIA')
$search = Invoke-RestMethod "$base/api/entries?q=$query&category=PERSONAGENS"
Assert-Result ($search.id -contains 'lucia') 'Busca HTTP'
$place = Invoke-RestMethod "$base/api/entries/vice-city"
Assert-Result ($place.mapX -eq 72 -and $place.category -eq 'LUGARES') 'Detalhe HTTP'
foreach ($case in @(@('/api/entries/brian', 404), @('/api/entries/ausente', 404), @('/api/entries?category=INVALIDA', 400), @('/api/desconhecida', 404))) {
    $status = 0
    try { Invoke-WebRequest "$base$($case[0])" -UseBasicParsing | Out-Null }
    catch { $status = [int]$_.Exception.Response.StatusCode }
    Assert-Result ($status -eq $case[1]) "Status esperado para $($case[0])"
}
$methodStatus = 0
try { Invoke-WebRequest "$base/api/entries" -Method POST -UseBasicParsing | Out-Null }
catch { $methodStatus = [int]$_.Exception.Response.StatusCode }
Assert-Result ($methodStatus -eq 405) 'Recusa de escrita'
Assert-Result ($health.version -eq 2) 'Versao atual da API'
$article = Invoke-RestMethod "$base/api/entries/texto-legendas"
Assert-Result ($article.sections.Count -eq 3 -and $article.relatedIds.Count -gt 0) 'Artigo aprofundado'
$quiz = Invoke-RestMethod "$base/api/quiz"
Assert-Result ($quiz.Count -eq 12 -and -not ($quiz[0].PSObject.Properties.Name -contains 'correctIndex')) 'Perguntas sem gabarito'
$themed = Invoke-RestMethod "$base/api/quiz?topic=guias"
Assert-Result ($themed.Count -eq 4) 'Filtro de tema'
$right = Invoke-RestMethod "$base/api/quiz/check?id=q-keys&answer=1"
$wrong = Invoke-RestMethod "$base/api/quiz/check?id=q-keys&answer=0"
Assert-Result ($right.correct -eq $true -and $wrong.correct -eq $false -and $wrong.explanation.Length -gt 0) 'Avaliacoes com explicacao'
foreach ($case in @(@('/api/quiz?topic=invalido', 400), @('/api/quiz/check?id=q-keys&answer=9', 400), @('/api/quiz/check?id=ausente&answer=0', 404), @('/api/quiz/check?id=q-keys&answer=texto', 400))) {
    $status = 0
    try { Invoke-WebRequest "$base$($case[0])" -UseBasicParsing | Out-Null }
    catch { $status = [int]$_.Exception.Response.StatusCode }
    Assert-Result ($status -eq $case[1]) "Status esperado para $($case[0])"
}
Write-Host "API: $checks verificacoes HTTP passaram."
