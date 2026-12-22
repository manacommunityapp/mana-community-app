param([Parameter(Mandatory=$true)][string]$BackendRoot)
$ErrorActionPreference = 'Stop'
if (-not $env:DB_PASSWORD) { throw 'Set DB_PASSWORD for the local PostgreSQL test database before starting.' }
$taskRoot = (Resolve-Path -LiteralPath $BackendRoot).Path
$taskJar = Join-Path $taskRoot 'target/manacommunity-0.0.1-SNAPSHOT.jar'
if (-not (Test-Path -LiteralPath $taskJar)) { throw 'Build the backend JAR first.' }
$taskRun = Join-Path $taskRoot 'target/local-run/isolated'
New-Item -ItemType Directory -Path $taskRun -Force | Out-Null
$taskSettings = @'
server:
  address: 127.0.0.1
  port: 8092
spring:
  main:
    allow-bean-definition-overriding: true
  datasource:
    url: jdbc:postgresql://127.0.0.1:5432/mana_portal_verify_20261222?currentSchema=manacommunity,public
    username: postgres
    password: ${DB_PASSWORD}
  jpa:
    hibernate:
      ddl-auto: validate
    properties:
      hibernate:
        default_schema: manacommunity
  flyway:
    enabled: false
  data:
    redis:
      host: 127.0.0.1
      port: 6379
      database: 13
  mail:
    host: 127.0.0.1
    port: 1025
app:
  security:
    mock-auth-enabled: false
  mail:
    enabled: false
  cors:
    allowed-origins: http://127.0.0.1:5173,http://127.0.0.1:5174,http://127.0.0.1:5175,http://127.0.0.1:5176,http://127.0.0.1:5177,http://127.0.0.1:5178,http://127.0.0.1:5179,http://127.0.0.1:5180
'@
Set-Content -LiteralPath (Join-Path $taskRun 'application.yaml') -Value $taskSettings
$taskNames = @('JWT_SECRET','MANA_ENCRYPTION_FIELD_KEY','MANA_KYC_ID_PEPPER','MANA_GATE_ID_SECRET','JASYPT_ENCRYPTOR_PASSWORD','LOG_DIR','AUTH_CACHE_ENABLED','APP_MAIL_ENABLED','BREVO_ENABLED','SMS_ENABLED','APP_SQS_ENABLED')
$taskPrevious = @{}
foreach($taskName in $taskNames) { $taskPrevious[$taskName] = [Environment]::GetEnvironmentVariable($taskName,'Process') }
try {
  foreach($taskName in @('JWT_SECRET','MANA_KYC_ID_PEPPER','MANA_GATE_ID_SECRET','JASYPT_ENCRYPTOR_PASSWORD')) {
    $taskBytes = New-Object byte[] 48
    [System.Security.Cryptography.RandomNumberGenerator]::Fill($taskBytes)
    [Environment]::SetEnvironmentVariable($taskName,[Convert]::ToBase64String($taskBytes),'Process')
  }
  $taskBytes = New-Object byte[] 32
  [System.Security.Cryptography.RandomNumberGenerator]::Fill($taskBytes)
  $env:MANA_ENCRYPTION_FIELD_KEY = [Convert]::ToBase64String($taskBytes)
  $env:LOG_DIR = Join-Path $taskRun 'logs'
  foreach($taskName in @('AUTH_CACHE_ENABLED','APP_MAIL_ENABLED','BREVO_ENABLED','SMS_ENABLED','APP_SQS_ENABLED')) {
    [Environment]::SetEnvironmentVariable($taskName,'false','Process')
  }
  $taskJava = (Get-Command java.exe -ErrorAction Stop).Source
  $taskProcess = Start-Process -FilePath $taskJava -ArgumentList @('-Xmx3g','-jar','target/manacommunity-0.0.1-SNAPSHOT.jar','--spring.profiles.active=local','--spring.config.additional-location=optional:file:./target/local-run/isolated/') -WorkingDirectory $taskRoot -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $taskRun 'stdout.log') -RedirectStandardError (Join-Path $taskRun 'stderr.log')
  Set-Content -LiteralPath (Join-Path $taskRun 'launcher.pid') -Value $taskProcess.Id
  Write-Output "Started isolated backend launcher $($taskProcess.Id). Verify startup in target/local-run/isolated/stdout.log."
} finally {
  foreach($taskName in $taskNames) { [Environment]::SetEnvironmentVariable($taskName,$taskPrevious[$taskName],'Process') }
  $taskBytes = $null
}
