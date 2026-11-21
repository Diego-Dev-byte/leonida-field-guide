. (Join-Path $PSScriptRoot 'java-env.ps1')
if ($env:LEONIDA_TEST_POSTGRES -ne 'true' -or $env:JDBC_DATABASE_URL -notmatch '/leonida_test$') {
    throw 'Configure LEONIDA_TEST_POSTGRES=true e um banco descartável leonida_test. Nunca use o banco público nos testes.'
}
Build-Backend
$tests = @(Get-ChildItem (Join-Path $projectRoot 'backend/src/test/java') -Filter '*.java' -Recurse | ForEach-Object FullName)
& $javaCompiler --release 21 -encoding UTF-8 -cp $classes -d $classes @tests
if ($LASTEXITCODE -ne 0) { throw 'Falha ao compilar testes.' }
& $javaRunner -cp $backendClasspath br.edu.leonida.CommunityTest
if ($LASTEXITCODE -ne 0) { throw 'Testes HTTP com PostgreSQL falharam.' }
& $javaRunner -cp $backendClasspath br.edu.leonida.PostgresRepositoryTest
if ($LASTEXITCODE -ne 0) { throw 'Testes transacionais PostgreSQL falharam.' }
