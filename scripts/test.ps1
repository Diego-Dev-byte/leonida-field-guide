. (Join-Path $PSScriptRoot 'java-env.ps1')
Build-Backend
$tests = @(Get-ChildItem (Join-Path $projectRoot 'backend/src/test/java') -Filter '*.java' -Recurse | ForEach-Object FullName)
& $javaCompiler --release 21 -encoding UTF-8 -cp $classes -d $classes @tests
if ($LASTEXITCODE -ne 0) { throw 'Falha ao compilar testes.' }
& $javaRunner -cp $classes br.edu.leonida.CatalogTest
if ($LASTEXITCODE -ne 0) { throw 'Testes Java falharam.' }
& $javaRunner -cp $classes br.edu.leonida.CommunityTest
if ($LASTEXITCODE -ne 0) { throw 'Testes da comunidade falharam.' }
& $javaRunner -cp $classes br.edu.leonida.DeploymentTest
if ($LASTEXITCODE -ne 0) { throw 'Testes de deploy falharam.' }
& $javaRunner -cp $classes br.edu.leonida.Main --export (Join-Path $projectRoot 'frontend/public/catalog.json')
if ($LASTEXITCODE -ne 0) { throw 'Exportacao do catalogo falhou.' }
& $javaRunner -cp $classes br.edu.leonida.Main --export-quiz (Join-Path $projectRoot 'frontend/public/quiz.json')
if ($LASTEXITCODE -ne 0) { throw 'Exportacao do quiz falhou.' }
Push-Location (Join-Path $projectRoot 'frontend')
try {
    & npm.cmd test
    if ($LASTEXITCODE -ne 0) { throw 'Testes do frontend falharam.' }
    & npm.cmd run build
    if ($LASTEXITCODE -ne 0) { throw 'Build do frontend falhou.' }
} finally { Pop-Location }
