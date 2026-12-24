# Starts a long render that goes on when the editor or terminal that started it is closed:
#   powershell -File tools/promo/look/outside.ps1 build/film/run.sh
# Stop it by the number it prints (Stop-Process -Id N), never by the name of the program.
param([Parameter(Mandatory)][string]$Script)
$bash = 'C:\Program Files\Git\bin\bash.exe'
$full = (Resolve-Path $Script).Path -replace '\\', '/'
$su = New-CimInstance -ClassName Win32_ProcessStartup -ClientOnly -Property @{ ShowWindow = [uint16]0; PriorityClass = [uint32]16384 }
$r = Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{ CommandLine = "`"$bash`" -l `"$full`""; CurrentDirectory = (Get-Location).Path; ProcessStartupInformation = $su }
"started $($r.ProcessId)"
