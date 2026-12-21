param(
  [string]$ApiBaseUrl = "https://bharat-backend-ccd0.onrender.com/api",
  [string]$CustomerLogoPath = "",
  [string]$SellerLogoPath = ""
)

$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Drawing
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

$gitRoot = "C:\Users\Aadil\Desktop\bharat-quick-commerce"
$workRoot = "C:\Users\Aadil\Desktop\new project"

function Save-ResizedPng {
  param(
    [System.Drawing.Image]$SrcImage,
    [int]$Size,
    [string]$OutPath,
    [switch]$RoundMask
  )
  $dir = Split-Path $OutPath -Parent
  if (-not (Test-Path $dir)) { New-Item -ItemType Directory -Path $dir -Force | Out-Null }

  $bmp = New-Object System.Drawing.Bitmap($Size, $Size)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  try {
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    $g.Clear([System.Drawing.Color]::Transparent)

    if ($RoundMask) {
      $path = New-Object System.Drawing.Drawing2D.GraphicsPath
      $path.AddEllipse(0, 0, $Size, $Size)
      $g.SetClip($path)
    }

    $g.DrawImage($SrcImage, 0, 0, $Size, $Size)
  } finally {
    $g.Dispose()
  }
  $bmp.Save($OutPath, [System.Drawing.Imaging.ImageFormat]::Png)
  $bmp.Dispose()
}

function Load-LogoImage {
  param(
    [string]$LocalPath,
    [string]$RemoteUrl
  )
  if ($LocalPath -and (Test-Path $LocalPath)) {
    return [System.Drawing.Image]::FromFile((Resolve-Path $LocalPath).Path)
  }
  $tmp = [System.IO.Path]::GetTempFileName()
  try {
    Invoke-WebRequest -Uri $RemoteUrl -OutFile $tmp -UseBasicParsing -TimeoutSec 25
    $bytes = [System.IO.File]::ReadAllBytes($tmp)
    $ms = New-Object System.IO.MemoryStream(, $bytes)
    return [System.Drawing.Image]::FromStream($ms)
  } finally {
    if (Test-Path $tmp) { Remove-Item $tmp -Force }
  }
}

function Apply-AndroidAppIcons {
  param(
    [string]$AppDirName,
    [System.Drawing.Image]$Img
  )
  $densities = @{
    "mipmap-mdpi" = @{ base = 48; fg = 108 }
    "mipmap-hdpi" = @{ base = 72; fg = 162 }
    "mipmap-xhdpi" = @{ base = 96; fg = 216 }
    "mipmap-xxhdpi" = @{ base = 144; fg = 324 }
    "mipmap-xxxhdpi" = @{ base = 192; fg = 432 }
  }

  foreach ($root in @($gitRoot, $workRoot)) {
    $resDir = Join-Path $root "$AppDirName\android\app\src\main\res"
    $pubDir = Join-Path $root "$AppDirName\public"

    foreach ($d in $densities.Keys) {
      $sizes = $densities[$d]
      Save-ResizedPng -SrcImage $Img -Size $sizes.base -OutPath (Join-Path $resDir "$d\ic_launcher.png")
      Save-ResizedPng -SrcImage $Img -Size $sizes.base -OutPath (Join-Path $resDir "$d\ic_launcher_round.png") -RoundMask
      Save-ResizedPng -SrcImage $Img -Size $sizes.fg -OutPath (Join-Path $resDir "$d\ic_launcher_foreground.png")
    }

    Save-ResizedPng -SrcImage $Img -Size 512 -OutPath (Join-Path $pubDir "logo.png")
    Save-ResizedPng -SrcImage $Img -Size 512 -OutPath (Join-Path $pubDir "logo.webp")
    Save-ResizedPng -SrcImage $Img -Size 64 -OutPath (Join-Path $pubDir "favicon.ico")
  }
  Write-Host "ICONS_UPDATED=$AppDirName"
}

Write-Host "Fetching live logos from $ApiBaseUrl..."
$custImg = Load-LogoImage -LocalPath $CustomerLogoPath -RemoteUrl "$ApiBaseUrl/customer/logo/customer.png?t=$([DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds())"
$sellImg = Load-LogoImage -LocalPath $SellerLogoPath -RemoteUrl "$ApiBaseUrl/customer/logo/seller.png?t=$([DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds())"

try {
  Apply-AndroidAppIcons -AppDirName "client-customer" -Img $custImg
  Apply-AndroidAppIcons -AppDirName "client-seller" -Img $sellImg
} finally {
  if ($custImg) { $custImg.Dispose() }
  if ($sellImg) { $sellImg.Dispose() }
}

$env:JAVA_HOME = "C:\Program Files\Android\Android Studio\jbr"
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"

foreach ($pair in @(
  @{ dir = "client-customer"; apk = "BharatBasket-Customer.apk" },
  @{ dir = "client-seller"; apk = "BharatBasket-Seller.apk" }
)) {
  Set-Location (Join-Path $workRoot "$($pair.dir)\android")
  .\gradlew.bat assembleRelease --no-daemon; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
  $outApk = Join-Path $workRoot "$($pair.dir)\android\app\build\outputs\apk\release\app-release.apk"
  Copy-Item $outApk (Join-Path $gitRoot "assets\downloads\$($pair.apk)") -Force
  Copy-Item $outApk (Join-Path $gitRoot "$($pair.dir)\public\$($pair.apk)") -Force
  Copy-Item $outApk (Join-Path $workRoot "assets\downloads\$($pair.apk)") -Force
  Copy-Item $outApk (Join-Path $workRoot "$($pair.dir)\public\$($pair.apk)") -Force
  Write-Host "REBUILT=$($pair.apk)"
}
