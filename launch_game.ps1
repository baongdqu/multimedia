$ErrorActionPreference = 'SilentlyContinue'
$ProjectDir = Split-Path -Parent $MyInvocation.MyCommand.Path

function Find-RunningPort {
  foreach ($port in 5173..5179) {
    $client = New-Object System.Net.Sockets.TcpClient
    try {
      $iar = $client.BeginConnect('127.0.0.1', $port, $null, $null)
      if ($iar.AsyncWaitHandle.WaitOne(180, $false)) {
        $client.EndConnect($iar)
        return $port
      }
    } catch {
    } finally {
      $client.Close()
    }
  }
  return $null
}

$activePort = Find-RunningPort
if ($activePort) {
  Write-Host "Server Vite dang chay san tai http://localhost:$activePort/ -> Dang mo game..." -ForegroundColor Green
  Start-Process "http://localhost:$activePort/"
  exit 0
}

Write-Host "Chua thay server Vite. Dang khoi dong npm run dev..." -ForegroundColor Cyan
Start-Process -FilePath "cmd.exe" -ArgumentList "/k cd /d `"$ProjectDir`" && npm run dev" -WorkingDirectory $ProjectDir

for ($i = 0; $i -lt 45; $i++) {
  Start-Sleep -Milliseconds 500
  $activePort = Find-RunningPort
  if ($activePort) {
    Write-Host "Server da san sang tai http://localhost:$activePort/ -> Dang mo game!" -ForegroundColor Green
    Start-Process "http://localhost:$activePort/"
    exit 0
  }
}

Write-Host "Het thoi gian cho server Vite. Vui long kiem tra cua so terminal npm run dev." -ForegroundColor Yellow
