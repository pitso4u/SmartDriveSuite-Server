# PowerShell script to convert PNG to ICO format
# ICO files can embed PNG data, which Windows 10/11 supports

param(
    [string]$PngPath = (Join-Path $PSScriptRoot "start-alllogo.png"),
    [string]$IcoPath = (Join-Path $PSScriptRoot "start-alllogo.ico")
)

Add-Type -AssemblyName System.Drawing

if (-not (Test-Path $PngPath)) {
    Write-Host "Error: PNG file not found at: $PngPath" -ForegroundColor Red
    exit 1
}

Write-Host "Converting PNG to ICO format..." -ForegroundColor Cyan
Write-Host "Source: $PngPath" -ForegroundColor White
Write-Host "Target: $IcoPath" -ForegroundColor White

try {
    # Load the PNG image
    $pngImage = [System.Drawing.Image]::FromFile($PngPath)
    $width = $pngImage.Width
    $height = $pngImage.Height
    
    Write-Host "Image dimensions: ${width}x${height}" -ForegroundColor Gray
    
    # Read PNG file bytes
    $pngBytes = [System.IO.File]::ReadAllBytes($PngPath)
    $pngSize = $pngBytes.Length
    
    # Create ICO file stream
    $icoStream = New-Object System.IO.FileStream($IcoPath, [System.IO.FileMode]::Create)
    
    # ICO Header (6 bytes)
    $icoStream.WriteByte(0)  # Reserved (must be 0)
    $icoStream.WriteByte(0)
    $icoStream.WriteByte(1)  # Type (1 = ICO)
    $icoStream.WriteByte(0)
    $icoStream.WriteByte(1)  # Number of images
    $icoStream.WriteByte(0)
    
    # Image Directory Entry (16 bytes)
    # Width (1 byte) - 0 means 256 or larger pixels
    if ($width -ge 256) {
        $icoStream.WriteByte(0)
    } else {
        $icoStream.WriteByte([byte]$width)
    }
    
    # Height (1 byte) - 0 means 256 or larger pixels
    if ($height -ge 256) {
        $icoStream.WriteByte(0)
    } else {
        $icoStream.WriteByte([byte]$height)
    }
    
    $icoStream.WriteByte(0)  # Color palette (0 = no palette)
    $icoStream.WriteByte(0)  # Reserved
    $icoStream.WriteByte(1)  # Color planes
    $icoStream.WriteByte(0)
    $icoStream.WriteByte(32) # Bits per pixel
    $icoStream.WriteByte(0)
    
    # Image data size (4 bytes)
    $sizeBytes = [BitConverter]::GetBytes($pngSize)
    $icoStream.Write($sizeBytes, 0, 4)
    
    # Image data offset (4 bytes) - starts after header (6) + directory entry (16) = 22
    $offsetBytes = [BitConverter]::GetBytes(22)
    $icoStream.Write($offsetBytes, 0, 4)
    
    # Write PNG data
    $icoStream.Write($pngBytes, 0, $pngSize)
    
    # Close stream
    $icoStream.Close()
    
    # Clean up
    $pngImage.Dispose()
    
    Write-Host ""
    Write-Host "Conversion successful!" -ForegroundColor Green
    Write-Host "ICO file created at: $IcoPath" -ForegroundColor Green
    Write-Host "File size: $((Get-Item $IcoPath).Length) bytes" -ForegroundColor Gray
}
catch {
    Write-Host ""
    Write-Host "Error during conversion: $($_.Exception.Message)" -ForegroundColor Red
    if ($icoStream) { $icoStream.Close() }
    exit 1
}

