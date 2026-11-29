$ErrorActionPreference = 'Stop'
$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot '../..')).Path
Set-Location -LiteralPath $repoRoot
$localRoot = Join-Path $repoRoot '.android-local'
$downloadRoot = Join-Path $localRoot 'downloads'
New-Item -ItemType Directory -Force $downloadRoot | Out-Null

function Get-VerifiedArchive($Url, $File, $Sha256, $Destination) {
    if (!(Test-Path -LiteralPath $File)) {
        & curl.exe -L --fail --silent --show-error $Url -o $File
        if ($LASTEXITCODE -ne 0) { throw "Download failed: $Url" }
    }
    if ((Get-FileHash -LiteralPath $File -Algorithm SHA256).Hash.ToLowerInvariant() -ne $Sha256) {
        throw "Checksum mismatch: $File"
    }
    Expand-Archive -LiteralPath $File -DestinationPath $Destination -Force
}

Get-VerifiedArchive 'https://github.com/adoptium/temurin21-binaries/releases/download/jdk-21.0.13.1%2B2/OpenJDK21U-jdk_x64_windows_hotspot_21.0.13.1_2.zip' (Join-Path $downloadRoot 'jdk.zip') 'bbebea1469996b276683c9299c227b294f85c847039c82633218186a4ad4fbf2' (Join-Path $localRoot 'jdk')
Get-VerifiedArchive 'https://dl.google.com/android/repository/commandlinetools-win-15859902_latest.zip' (Join-Path $downloadRoot 'android-tools.zip') '90ae805d20434428bffcb699c290860f19bb5f66a67e6b330067e3de801fb04a' (Join-Path $localRoot 'sdk')
$env:JAVA_HOME = Join-Path $localRoot 'jdk/jdk-21.0.13.1+2'
$env:ANDROID_HOME = Join-Path $localRoot 'sdk'
# Present the SDK license agreements for acceptance when setting up another machine.
$ErrorActionPreference = 'Continue'
& "$env:ANDROID_HOME/cmdline-tools/bin/sdkmanager.bat" --sdk_root=$env:ANDROID_HOME --licenses
if ($LASTEXITCODE -ne 0) { throw 'SDK license acceptance failed.' }
& "$env:ANDROID_HOME/cmdline-tools/bin/sdkmanager.bat" --sdk_root=$env:ANDROID_HOME 'platform-tools' 'platforms;android-36' 'build-tools;36.0.0'
if ($LASTEXITCODE -ne 0) { throw 'SDK installation failed.' }
& npm.cmd ci --prefix tools/android --no-audit --no-fund
if ($LASTEXITCODE -ne 0) { throw 'Bubblewrap installation failed.' }
