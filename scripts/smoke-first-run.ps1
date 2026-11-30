# Fresh profile must disclose anonymous counting before launching the helper.
$ErrorActionPreference = 'Stop'
$exe = Join-Path (Get-Location) 'dist/win-unpacked/LittleWriter.exe'
$root = Join-Path $env:RUNNER_TEMP ('lw-first-run-' + [guid]::NewGuid().ToString('N'))
New-Item -Path $root -ItemType Directory -Force | Out-Null
$old = $env:LITTLEWRITER_SMOKE_USER_DATA
$proc = $null
try {
  $env:LITTLEWRITER_SMOKE_USER_DATA = $root
  $proc = Start-Process -FilePath $exe -ArgumentList '--disable-gpu' -PassThru -RedirectStandardOutput (Join-Path $root 'stdout.txt') -RedirectStandardError (Join-Path $root 'stderr.txt')
  $env:LITTLEWRITER_SMOKE_USER_DATA = $old
  $ready = $false
  for($i=0;$i -lt 35;$i++) {
    Start-Sleep -Milliseconds 400
    if($proc.HasExited) { throw 'Fresh install exited before showing setup.' }
    $log = Get-Content (Join-Path $root 'stderr.txt') -Raw -ErrorAction SilentlyContinue
    if($log -match 'Fresh setup stays paused: true') { $ready = $true; break }
  }
  if(-not $ready) { throw "Fresh install did not display setup while paused: $log" }
  $helpers = @(Get-CimInstance Win32_Process | Where-Object { $_.Name -eq 'powershell.exe' -and $_.CommandLine -like '*global-keys.ps1*' -and $_.CommandLine -notlike '*ValidateOnly*' })
  if($helpers.Count -gt 0) { throw 'Keyboard helper started before first-run disclosure.' }
  Write-Output 'First-run choices shown; background counting remains off until setup is completed.'
} finally {
  $env:LITTLEWRITER_SMOKE_USER_DATA = $old
  if($proc) { Stop-Process -Id $proc.Id -Force -ErrorAction SilentlyContinue }
  Remove-Item -Path $root -Recurse -Force -ErrorAction SilentlyContinue
}
