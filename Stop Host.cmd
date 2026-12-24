@echo off
setlocal
cd /d "%~dp0"
powershell.exe -NoProfile -Command "$target = (Resolve-Path -LiteralPath '.\server.mjs').Path; $found = Get-CimInstance Win32_Process -Filter 'Name=''node.exe''' | Where-Object { $_.CommandLine -and $_.CommandLine.IndexOf(([char]34 + $target + [char]34), [StringComparison]::OrdinalIgnoreCase) -ge 0 }; if ($found) { foreach ($p in $found) { Stop-Process -Id $p.ProcessId }; Write-Host 'Faultline host stopped.' } else { Write-Host 'This copy of Faultline is not hosting.' }"
