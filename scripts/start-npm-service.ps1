param(
  [Parameter(Mandatory = $true)]
  [string]$Root,

  [Parameter(Mandatory = $true)]
  [string]$Workspace,

  [Parameter(Mandatory = $true)]
  [string]$StdOutLog,

  [Parameter(Mandatory = $true)]
  [string]$StdErrLog
)

$cmd = 'cd /d "{0}" && npm run dev -w {1} 1>>"{2}" 2>>"{3}"' -f $Root, $Workspace, $StdOutLog, $StdErrLog
Start-Process -WindowStyle Hidden -FilePath 'cmd.exe' -ArgumentList '/d', '/s', '/c', $cmd -WorkingDirectory $Root | Out-Null
