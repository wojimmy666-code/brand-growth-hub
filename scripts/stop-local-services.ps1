param(
  [int[]]$Ports = @(3000, 3001),
  [switch]$Force
)

$ErrorActionPreference = 'Stop'

function Get-ListeningProcesses {
  param([int]$Port)

  Get-NetTCPConnection -State Listen -LocalPort $Port -ErrorAction SilentlyContinue |
    Select-Object -ExpandProperty OwningProcess -Unique |
    Where-Object { $_ -gt 0 }
}

function Get-ProcessCommandLine {
  param([int]$ProcessId)

  try {
    $process = Get-CimInstance Win32_Process -Filter "ProcessId = $ProcessId"
    return $process.CommandLine
  } catch {
    return $null
  }
}

Write-Host '============================================'
Write-Host 'BrandGrowthHub stop local services'
Write-Host '============================================'

$stopped = @()
$skipped = @()

foreach ($port in $Ports) {
  $pids = @(Get-ListeningProcesses -Port $port)
  if (-not $pids.Count) {
    Write-Host "[INFO] No listener found on port $port."
    continue
  }

  foreach ($pid in $pids) {
    $cmdline = Get-ProcessCommandLine -ProcessId $pid
    $shouldStop = $true

    if (-not $Force) {
      if ($cmdline) {
        $normalized = $cmdline.ToLowerInvariant()
        $shouldStop = $normalized -match 'npm run dev|next dev|nest start|@bgh/web|@bgh/api|concurrently'
      } else {
        $shouldStop = $false
      }
    }

    if ($shouldStop) {
      Write-Host "[INFO] Stopping PID $pid on port $port"
      Stop-Process -Id $pid -Force
      $stopped += [pscustomobject]@{
        Port = $port
        Pid = $pid
        CommandLine = $cmdline
      }
    } else {
      Write-Host "[WARN] Skipping PID $pid on port $port because it does not look like a BrandGrowthHub service."
      $skipped += [pscustomobject]@{
        Port = $port
        Pid = $pid
        CommandLine = $cmdline
      }
    }
  }
}

Write-Host ''
Write-Host 'Summary:'
if ($stopped.Count) {
  Write-Host ('Stopped: ' + ($stopped.Count))
}
if ($skipped.Count) {
  Write-Host ('Skipped: ' + ($skipped.Count))
}
if (-not $stopped.Count -and -not $skipped.Count) {
  Write-Host 'Nothing to do.'
}
