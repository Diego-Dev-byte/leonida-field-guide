param([switch]$BuildOnly, [switch]$Export)
. (Join-Path $PSScriptRoot 'java-env.ps1')
Build-Backend
if ($Export) {
    & $javaRunner -cp $classes br.edu.leonida.Main --export (Join-Path $projectRoot 'frontend/public/catalog.json')
    if ($LASTEXITCODE -ne 0) { throw 'Falha ao exportar catálogo.' }
    & $javaRunner -cp $classes br.edu.leonida.Main --export-quiz (Join-Path $projectRoot 'frontend/public/quiz.json')
    if ($LASTEXITCODE -ne 0) { throw 'Falha ao exportar quiz.' }
    Write-Host 'Catálogo exportado do Java para o frontend.'
}
if (-not $BuildOnly) {
    & $javaRunner -cp $backendClasspath br.edu.leonida.Main
    if ($LASTEXITCODE -ne 0) { throw 'A API Java encerrou com erro. Confira a mensagem acima.' }
}
