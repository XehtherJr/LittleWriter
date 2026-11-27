# CI-only smoke test: launch the unpacked app with isolated APPDATA, type synthetic keys
# outside the hidden dashboard and check that the app persists anonymous counts.
$ErrorActionPreference = 'Stop'
$exe = Join-Path (Get-Location) 'dist/win-unpacked/LittleWriter.exe'
if (-not (Test-Path $exe)) { throw "Missing unpacked Windows app: $exe" }
$root = Join-Path $env:RUNNER_TEMP ('littlewriter-smoke-' + [guid]::NewGuid().ToString('N'))
$saveDir = Join-Path ([Environment]::GetFolderPath('ApplicationData')) 'LittleWriter'
New-Item -Path $saveDir -ItemType Directory -Force | Out-Null
$savePath = Join-Path $saveDir 'littlewriter-save.json'
[System.IO.File]::WriteAllText($savePath, '{"version":4,"settings":{"globalCounting":true}}', (New-Object System.Text.UTF8Encoding($false)))
if (Test-Path $savePath) { throw 'Unexpected preexisting CI runner save. Refusing to overwrite it.' }
$proc = $null
try {
  $proc = Start-Process -FilePath $exe -ArgumentList '--disable-gpu' -PassThru -RedirectStandardOutput (Join-Path $root 'stdout.txt') -RedirectStandardError (Join-Path $root 'stderr.txt')
  Start-Sleep -Seconds 12 # first Electron launch + PowerShell Add-Type compilation
  if ($proc.HasExited) { throw 'The packaged app exited before receiving typing.' }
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
    throw "No external typing persisted. Save directory: $saveDir; Files: $((Get-ChildItem $saveDir -Name) -join ','); Children: $children; stderr: $errText; Save: $(Get-Content $savePath -Raw)"
  }
  if (-not $state.settings.globalCounting) { throw 'Counter preference changed unexpectedly.' }
  Write-Output "Packaged Electron app saved $($state.stats.totalKeystrokes) external presses."
} finally {
  if ($proc) {
    Get-CimInstance Win32_Process | Where-Object { $_.ParentProcessId -eq $proc.Id -and $_.Name -like '*powershell*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
    Stop-Process -Id $proc.Id -Force -ErrorAction SilentlyContinue
  }
  Remove-Item -Path $savePath -Force -ErrorAction SilentlyContinue
  Remove-Item -Path $root -Recurse -Force -ErrorAction SilentlyContinue
}
