# PowerShell script to create a desktop shortcut for start-all.bat with custom icon

$DesktopPath = [Environment]::GetFolderPath("Desktop")
$ShortcutPath = Join-Path $DesktopPath "Start Server & Admin App.lnk"
$TargetPath = Join-Path $PSScriptRoot "start-all.bat"
$PngIconPath = Join-Path $PSScriptRoot "start-alllogo.png"
$IcoIconPath = Join-Path $PSScriptRoot "start-alllogo.ico"
$WorkingDirectory = $PSScriptRoot

# Convert PNG to ICO if ICO doesn't exist, or use existing ICO
$IconPath = $null

if (Test-Path $IcoIconPath) {
    $IconPath = $IcoIconPath
    Write-Host "Found ICO icon file: $IcoIconPath" -ForegroundColor Green
}
elseif (Test-Path $PngIconPath) {
    Write-Host "ICO file not found. Converting PNG to ICO..." -ForegroundColor Yellow
    
    # Run the conversion script
    $convertScript = Join-Path $PSScriptRoot "convert-png-to-ico.ps1"
    if (Test-Path $convertScript) {
        try {
            & powershell -ExecutionPolicy Bypass -File $convertScript -PngPath $PngIconPath -IcoPath $IcoIconPath
            if (Test-Path $IcoIconPath) {
                $IconPath = $IcoIconPath
                Write-Host "Successfully converted PNG to ICO!" -ForegroundColor Green
            }
        }
        catch {
            Write-Host "Warning: Could not convert PNG to ICO." -ForegroundColor Yellow
            Write-Host "Error: $($_.Exception.Message)" -ForegroundColor Red
        }
    }
    else {
        Write-Host "Warning: Conversion script not found. Using PNG directly (may not work)." -ForegroundColor Yellow
        $IconPath = $PngIconPath
    }
}
else {
    Write-Host "Warning: Icon file not found. Shortcut will use default icon." -ForegroundColor Yellow
}

# Create WScript Shell object
$WScriptShell = New-Object -ComObject WScript.Shell

# Create the shortcut
$Shortcut = $WScriptShell.CreateShortcut($ShortcutPath)
$Shortcut.TargetPath = $TargetPath
$Shortcut.WorkingDirectory = $WorkingDirectory
$Shortcut.Description = "Start SmartDriveSuite Server and Admin App"

# Set icon if available
if ($IconPath -and (Test-Path $IconPath)) {
    $Shortcut.IconLocation = "$IconPath,0"
    Write-Host "Icon set to: $IconPath" -ForegroundColor Green
}

# Save the shortcut
$Shortcut.Save()

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Desktop shortcut created successfully!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Location: $ShortcutPath" -ForegroundColor Yellow
if ($IconPath) {
    Write-Host "Icon: $IconPath" -ForegroundColor Cyan
}
Write-Host ""
Write-Host "You can now double-click the shortcut on your desktop to start both services." -ForegroundColor Green
Write-Host ""

