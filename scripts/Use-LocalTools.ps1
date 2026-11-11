$projectRoot = Split-Path -Parent $PSScriptRoot
$phpDirectory = Join-Path $projectRoot '.tools\php'
if (Test-Path -LiteralPath (Join-Path $phpDirectory 'php.exe')) {
    $env:PATH = $phpDirectory + ';' + (Join-Path $projectRoot '.tools') + ';' + $env:PATH
    $env:COMPOSER_HOME = Join-Path $projectRoot '.tools\composer-home'
    $env:COMPOSER_CACHE_DIR = Join-Path $projectRoot '.tools\composer-cache'
}
$env:npm_config_cache = Join-Path $projectRoot '.tools\npm-cache'
