# Windows PowerShell treats normal Java stderr output as non-terminating errors.
# Check each native exit code explicitly instead of stopping on those messages.
$ErrorActionPreference = 'Continue'
$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot '../..')).Path
Set-Location -LiteralPath $repoRoot
$localRoot = Join-Path $repoRoot '.android-local'
$projectRoot = Join-Path $localRoot 'project'
$outputRoot = Join-Path $repoRoot 'android-release'
$previewConfig = Get-Content (Join-Path $PSScriptRoot 'twa-preview.json') -Raw | ConvertFrom-Json
$artifactVersion = $previewConfig.appVersion -replace '-preview$', ''
$jdkRoot = Get-ChildItem (Join-Path $localRoot 'jdk') -Directory | Select-Object -First 1
if (!$jdkRoot) { throw 'Install JDK 21 under .android-local/jdk first.' }
$env:JAVA_HOME = $jdkRoot.FullName
$env:ANDROID_HOME = Join-Path $localRoot 'sdk'
$env:GRADLE_USER_HOME = Join-Path $localRoot 'gradle'
$env:PATH = "$env:JAVA_HOME/bin;$env:PATH"
$keyFile = Join-Path $localRoot 'preview.jks'
$passwordFile = Join-Path $localRoot 'preview-key-password.txt'
if (!(Test-Path -LiteralPath $passwordFile)) {
    $randomBytes = New-Object byte[] 32
    $randomGenerator = [Security.Cryptography.RandomNumberGenerator]::Create()
    $randomGenerator.GetBytes($randomBytes)
    $randomGenerator.Dispose()
    $keyPassword = [Convert]::ToBase64String($randomBytes)
    [IO.File]::WriteAllText($passwordFile, $keyPassword)
    & icacls.exe $passwordFile /inheritance:r /grant:r "$([Security.Principal.WindowsIdentity]::GetCurrent().Name):(F)" | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'Could not restrict signing password permissions.' }
}
$env:EARTHLING_PREVIEW_KEY_PASSWORD = [IO.File]::ReadAllText($passwordFile)
try {
    if (!(Test-Path -LiteralPath $keyFile)) {
        & "$env:JAVA_HOME/bin/keytool.exe" -genkeypair -keystore $keyFile -alias earthling-preview -keyalg RSA -keysize 2048 -validity 3650 -storetype PKCS12 -storepass:env EARTHLING_PREVIEW_KEY_PASSWORD -keypass:env EARTHLING_PREVIEW_KEY_PASSWORD -dname 'CN=Earthling Android Preview, O=Earthling Game'
        if ($LASTEXITCODE -ne 0) { throw 'Preview key generation failed.' }
    }
    & icacls.exe $keyFile /inheritance:r /grant:r "$([Security.Principal.WindowsIdentity]::GetCurrent().Name):(F)" | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'Could not restrict signing key permissions.' }
    node tools/android/prepare.cjs
    if ($LASTEXITCODE -ne 0) { throw 'Android project generation failed.' }
    $sdkPath = $env:ANDROID_HOME.Replace('\', '/')
    [IO.File]::WriteAllText((Join-Path $projectRoot 'local.properties'), "sdk.dir=$sdkPath`n")
    Push-Location -LiteralPath $projectRoot
    try {
        & ./gradlew.bat --no-daemon --console=plain assembleRelease bundleRelease
        if ($LASTEXITCODE -ne 0) { throw 'Gradle build failed.' }
    } finally { Pop-Location }
    New-Item -ItemType Directory -Force $outputRoot | Out-Null
    $apkFile = Join-Path $outputRoot "earthling-preview-$artifactVersion.apk"
    $bundleFile = Join-Path $outputRoot "earthling-preview-$artifactVersion.aab"
    $buildTools = Join-Path $env:ANDROID_HOME 'build-tools/36.0.0'
    $alignedFile = Join-Path $localRoot 'preview-aligned.apk'
    & "$buildTools/zipalign.exe" -f -P 16 4 "$projectRoot/app/build/outputs/apk/release/app-release-unsigned.apk" $alignedFile
    if ($LASTEXITCODE -ne 0) { throw 'APK alignment failed.' }
    & "$buildTools/apksigner.bat" sign --ks $keyFile --ks-key-alias earthling-preview --ks-pass env:EARTHLING_PREVIEW_KEY_PASSWORD --key-pass env:EARTHLING_PREVIEW_KEY_PASSWORD --out $apkFile $alignedFile
    if ($LASTEXITCODE -ne 0) { throw 'APK signing failed.' }
    & "$env:JAVA_HOME/bin/jarsigner.exe" -keystore $keyFile -storepass:env EARTHLING_PREVIEW_KEY_PASSWORD -keypass:env EARTHLING_PREVIEW_KEY_PASSWORD -signedjar $bundleFile "$projectRoot/app/build/outputs/bundle/release/app-release.aab" earthling-preview
    if ($LASTEXITCODE -ne 0) { throw 'Bundle signing failed.' }
    & "$buildTools/apksigner.bat" verify --verbose --print-certs $apkFile
    if ($LASTEXITCODE -ne 0) { throw 'APK signature verification failed.' }
    & "$buildTools/zipalign.exe" -c -P 16 4 $apkFile
    if ($LASTEXITCODE -ne 0) { throw 'APK alignment verification failed.' }
    $packagedManifest = & "$buildTools/aapt.exe" dump xmltree $apkFile AndroidManifest.xml
    if ($LASTEXITCODE -ne 0) { throw 'Could not inspect the packaged Android manifest.' }
    if (!($packagedManifest -match 'com.google.androidbrowserhelper.trusted.ManageDataLauncherActivity')) {
        throw 'Required browser settings component is missing from the APK; startup would crash.'
    }
    $certificateFile = Join-Path $localRoot 'preview-cert.der'
    & "$env:JAVA_HOME/bin/keytool.exe" -exportcert -keystore $keyFile -alias earthling-preview -storepass:env EARTHLING_PREVIEW_KEY_PASSWORD -file $certificateFile
    if ($LASTEXITCODE -ne 0) { throw 'Certificate export failed.' }
    $certificateHash = (Get-FileHash -LiteralPath $certificateFile -Algorithm SHA256).Hash
    $fingerprint = ($certificateHash -split '(.{2})' | Where-Object { $_ }) -join ':'
    $assetLinks = @(@{ relation = @('delegate_permission/common.handle_all_urls'); target = @{ namespace = 'android_app'; package_name = 'com.earthlinggame.preview'; sha256_cert_fingerprints = @($fingerprint) } })
    [IO.File]::WriteAllText((Join-Path $outputRoot 'assetlinks.json'), (ConvertTo-Json -InputObject $assetLinks -Depth 5))
    $sourceHead = git rev-parse HEAD
    $receipt = @{ packageId = $previewConfig.packageId; version = $previewConfig.appVersion; website = "https://$($previewConfig.host)$($previewConfig.startUrl)"; sourceHead = $sourceHead; sourceHasLocalChanges = [bool](git status --porcelain); builtAt = [DateTime]::UtcNow.ToString('o'); certificateSha256 = $fingerprint; deviceTesting = 'pending'; artifacts = @(Get-FileHash $apkFile, $bundleFile -Algorithm SHA256 | Select-Object @{N='file';E={Split-Path $_.Path -Leaf}}, Hash) }
    [IO.File]::WriteAllText((Join-Path $outputRoot 'build-receipt.json'), ($receipt | ConvertTo-Json -Depth 5))
    Write-Host "Verified preview APK: $apkFile"
} finally { Remove-Item Env:EARTHLING_PREVIEW_KEY_PASSWORD -ErrorAction SilentlyContinue }
