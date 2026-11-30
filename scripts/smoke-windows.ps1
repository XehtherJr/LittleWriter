# CI-only smoke test: launch the unpacked app with isolated APPDATA, type synthetic keys
# outside the hidden dashboard and check that the app persists anonymous counts.
$ErrorActionPreference = 'Stop'
$exe = Join-Path (Get-Location) 'dist/win-unpacked/LittleWriter.exe'
if (-not (Test-Path $exe)) { throw "Missing unpacked Windows app: $exe" }
$root = Join-Path $env:RUNNER_TEMP ('littlewriter-smoke-' + [guid]::NewGuid().ToString('N'))
$saveDir = Join-Path $root 'isolated-save'
New-Item -Path $saveDir -ItemType Directory -Force | Out-Null
$savePath = Join-Path $saveDir 'littlewriter-save.json'
[System.IO.File]::WriteAllText($savePath, '{"version":4,"settings":{"globalCounting":true}}', (New-Object System.Text.UTF8Encoding($false)))
$proc = $null
$oldSmokeDir = $env:LITTLEWRITER_SMOKE_USER_DATA
try {
  $env:LITTLEWRITER_SMOKE_USER_DATA = $saveDir
  $proc = Start-Process -FilePath $exe -ArgumentList '--disable-gpu' -PassThru -RedirectStandardOutput (Join-Path $root 'stdout.txt') -RedirectStandardError (Join-Path $root 'stderr.txt')
  $env:LITTLEWRITER_SMOKE_USER_DATA = $oldSmokeDir
  $ready = $false
  for ($i = 0; $i -lt 90; $i++) {
    Start-Sleep -Milliseconds 400
    if ($proc.HasExited) { throw 'The packaged app exited before receiving typing.' }
    $startupLog = Get-Content (Join-Path $root 'stderr.txt') -Raw -ErrorAction SilentlyContinue
    if ($startupLog -match 'Counter ready for smoke') { $ready = $true; break }
  }
  if (-not $ready) {
    $startupSave = try { Get-Content $savePath -Raw | ConvertFrom-Json } catch { $null }
    $mainDiagnostics = Get-Content (Join-Path $saveDir 'smoke-main.log') -Raw -ErrorAction SilentlyContinue
    throw "Packaged counter never became ready: saveExists=$([bool]$startupSave), version=$($startupSave.version), optedIn=$($startupSave.settings.globalCounting), keys=$($startupSave.stats.totalKeystrokes); stderr=$startupLog; main=$mainDiagnostics"
  }
  Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
public static class SmokeKey {
  [DllImport("user32.dll")] public static extern void keybd_event(byte key, byte scan, uint flags, UIntPtr extra);
}
'@
  for ($i = 0; $i -lt 30; $i++) {
    [SmokeKey]::keybd_event(0x41, 0, 0, [UIntPtr]::Zero)
    [SmokeKey]::keybd_event(0x41, 0, 2, [UIntPtr]::Zero)
    Start-Sleep -Milliseconds 60
  }
  $observed = $false
  for ($i = 0; $i -lt 25; $i++) {
    Start-Sleep -Milliseconds 500
    try {
      $state = Get-Content $savePath -Raw | ConvertFrom-Json
      if ($state.stats.totalKeystrokes -ge 25) { $observed = $true; break }
    } catch { } # a save may be mid-update; retry
  }
  if (-not $observed) {
    $children = (Get-CimInstance Win32_Process | Where-Object { $_.ParentProcessId -eq $proc.Id } | Select-Object -ExpandProperty Name) -join ','
    $errText = Get-Content (Join-Path $root 'stderr.txt') -Raw -ErrorAction SilentlyContinue
    $saveText = Get-Content $savePath -Raw -ErrorAction SilentlyContinue
    $saved = try { $saveText | ConvertFrom-Json } catch { $null }
    throw "No external typing persisted. Preference=$($saved.settings.globalCounting), keys=$($saved.stats.totalKeystrokes), saveBytes=$($saveText.Length); children=$children; stderr=$($errText.Substring(0, [Math]::Min(6500, $errText.Length)))"
  }
  if (-not $state.settings.globalCounting) { throw 'Counter preference changed unexpectedly.' }
  $errText = Get-Content (Join-Path $root 'stderr.txt') -Raw -ErrorAction SilentlyContinue
  if ($errText -notmatch 'Companion controls ready: true') { throw "Companion preload or controls failed: $errText" }
  Write-Output "Packaged Electron app saved $($state.stats.totalKeystrokes) external presses."
  [System.IO.File]::WriteAllText((Join-Path $saveDir 'smoke-quit'), 'quit')
  $exited = $false
  for ($i = 0; $i -lt 30; $i++) {
    Start-Sleep -Milliseconds 400
    $proc.Refresh()
    if ($proc.HasExited) { $exited = $true; break }
  }
  if (-not $exited) { throw 'Corner Quit did not exit the packaged Electron process.' }
  $helpers = @(Get-CimInstance Win32_Process | Where-Object { $_.Name -eq 'powershell.exe' -and $_.CommandLine -like '*global-keys.ps1*' -and $_.CommandLine -notlike '*ValidateOnly*' })
  if ($helpers.Count -gt 0) { throw 'PowerShell keyboard helper survived app Quit.' }
  Write-Output 'Corner Quit closed Electron and its keyboard helper.'
} finally {
  $env:LITTLEWRITER_SMOKE_USER_DATA = $oldSmokeDir
  if ($proc) {
    Get-CimInstance Win32_Process | Where-Object { $_.ParentProcessId -eq $proc.Id -and $_.Name -like '*powershell*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
    Stop-Process -Id $proc.Id -Force -ErrorAction SilentlyContinue
  }
  Remove-Item -Path $root -Recurse -Force -ErrorAction SilentlyContinue
}
