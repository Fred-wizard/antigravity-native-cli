param(
    [string]$MagpiePath,
    [string]$InstallDirectory = (Join-Path $env:LOCALAPPDATA 'AntigravityNativeCLI\plugin'),
    [switch]$SkipLogin
)
$ErrorActionPreference = 'Stop'

if (!$MagpiePath) {
    $command = Get-Command magpie.exe -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($command) { $MagpiePath = $command.Source }
    else {
        $MagpiePath = (Read-Host 'Enter the full path to magpie.exe').Trim().Trim('"')
    }
}
if (!$MagpiePath -or !(Test-Path -LiteralPath $MagpiePath -PathType Leaf)) {
    throw 'Install Magpie first, then run Setup.cmd again.'
}
$MagpiePath = (Resolve-Path -LiteralPath $MagpiePath).Path
$manifest = Get-Content -LiteralPath (Join-Path $PSScriptRoot 'package.json') -Raw | ConvertFrom-Json
New-Item -ItemType Directory -Path $InstallDirectory -Force | Out-Null
$destination = (Resolve-Path -LiteralPath $InstallDirectory).Path
if ($destination -ne $PSScriptRoot) {
    foreach ($file in @('package.json') + @($manifest.files)) {
        Copy-Item -LiteralPath (Join-Path $PSScriptRoot $file) -Destination $destination -Force
    }
}
$entry = Join-Path $destination 'opencode.mjs'
Write-Host 'Registering Antigravity Native CLI in Magpie...'
& $MagpiePath plugin add $entry
if ($LASTEXITCODE) { throw 'Magpie could not register the plugin.' }

$cacheHome = if ($env:XDG_CACHE_HOME) { $env:XDG_CACHE_HOME } else { Join-Path $env:USERPROFILE '.cache' }
$runtimeDir = Join-Path $cacheHome 'magpie\bun'
$runtime = $null
for ($attempt = 0; $attempt -lt 20; $attempt++) {
    $runtime = Get-ChildItem -LiteralPath $runtimeDir -Filter 'magpie-bun.exe' -File -Recurse -ErrorAction SilentlyContinue |
        Where-Object Length -gt 1MB | Sort-Object LastWriteTime -Descending | Select-Object -First 1
    if ($runtime) { break }
    Start-Sleep -Seconds 2
}
if (!$runtime) {
    throw 'Magpie is still preparing its plugin runtime. Open Magpie, let it finish, then run Setup.cmd again.'
}
Write-Host 'Checking the official Antigravity CLI. Downloading it if required...'
& $runtime.FullName run (Join-Path $PSScriptRoot 'ensure-agy.mjs') $entry
if ($LASTEXITCODE) { throw 'Antigravity CLI setup failed. Check the error above and rerun Setup.cmd.' }

Write-Host 'Installed Antigravity Native CLI. Provider ID: agy-cli.'
if (!$SkipLogin) {
    Write-Host 'Opening the Magpie Google sign-in flow...'
    & $MagpiePath plugin login agy-cli 1
    if ($LASTEXITCODE) { throw 'The plugin and CLI are installed. Finish Google sign-in in the Magpie Providers page.' }
}
