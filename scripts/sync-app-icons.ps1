param(
  [string]$ApiBaseUrl = "https://bharat-backend-ccd0.onrender.com/api",
  [string]$CustomerLogoPath = "",
  [string]$SellerLogoPath = ""
)

$ErrorActionPreference = "Stop"
$gitRoot = "C:\Users\Aadil\Desktop\bharat-quick-commerce"
$workRoot = "C:\Users\Aadil\Desktop\new project"
$pyScript = Join-Path $gitRoot "scripts\generate_app_icons.py"

$pyArgs = @($pyScript, "--api", $ApiBaseUrl)
if ($CustomerLogoPath) { $pyArgs += @("--customer-logo", $CustomerLogoPath) }
if ($SellerLogoPath) { $pyArgs += @("--seller-logo", $SellerLogoPath) }

python @pyArgs; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

$env:JAVA_HOME = "C:\Program Files\Android\Android Studio\jbr"
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"

foreach ($pair in @(
  @{ dir = "client-customer"; apk = "BharatBasket-Customer.apk" },
  @{ dir = "client-seller"; apk = "BharatBasket-Seller.apk" }
)) {
  Set-Location (Join-Path $workRoot $pair.dir)
  npm run build:mobile; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
  npm run build; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
  npx cap sync android; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

  Set-Location (Join-Path $workRoot "$($pair.dir)\android")
  .\gradlew.bat assembleRelease --no-daemon; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
  $outApk = Join-Path $workRoot "$($pair.dir)\android\app\build\outputs\apk\release\app-release.apk"
  Copy-Item $outApk (Join-Path $gitRoot "assets\downloads\$($pair.apk)") -Force
  Copy-Item $outApk (Join-Path $gitRoot "$($pair.dir)\public\$($pair.apk)") -Force
  Copy-Item $outApk (Join-Path $workRoot "assets\downloads\$($pair.apk)") -Force
  Copy-Item $outApk (Join-Path $workRoot "$($pair.dir)\public\$($pair.apk)") -Force
  Write-Host "REBUILT=$($pair.apk)"
}
