$ErrorActionPreference='Stop'
Set-Location (Split-Path $PSScriptRoot)
function Run($exe) {
    & $exe @args
    if ($LASTEXITCODE -ne 0) {throw "$exe failed: $LASTEXITCODE"}
}
$homeDir="$env:LOCALAPPDATA\PineFort"
$tools=(Get-ChildItem "$homeDir\build" -Filter aapt2.exe -Recurse | Select-Object -First 1).DirectoryName
$jar=(Get-ChildItem "$homeDir\platform" -Filter android.jar -Recurse | Select-Object -First 1).FullName
if (!$tools -or !$jar) {throw 'Missing Android Build Tools or Platform 35'}
$out='android/out'
New-Item -ItemType Directory -Force -Path $out,release | Out-Null
Run node node_modules/vite/bin/vite.js build --assetsDir .
Run "$tools\aapt2.exe" compile --dir android/res -o "$out/res.zip"
Run "$tools\aapt2.exe" link -o "$out/app.apk" -I $jar --manifest android/AndroidManifest.xml -A dist "$out/res.zip"
Run javac -encoding UTF-8 --release 8 -classpath $jar -d "$out/classes" android/Game.java
Run jar cf "$out/code.jar" -C "$out/classes" .
Run java -cp "$tools\lib\d8.jar" com.android.tools.r8.D8 --min-api 26 --lib $jar --output $out "$out/code.jar"
Run jar uf "$out/app.apk" -C $out classes.dex
Run "$tools\zipalign.exe" -f 4 "$out/app.apk" "$out/aligned.apk"
$key="$homeDir\local.jks"
$env:FORT_PASS='android'
if (!(Test-Path $key)) {
    Run keytool -genkeypair -keystore $key '-storepass:env' FORT_PASS -alias fort -keyalg RSA -keysize 2048 -validity 10000 -dname 'CN=PineFort Local'
}
$apk='release/PineFort.apk'
Run java -jar "$tools\lib\apksigner.jar" sign --ks $key --ks-pass env:FORT_PASS --out $apk "$out/aligned.apk"
Run java -jar "$tools\lib\apksigner.jar" verify --verbose $apk
$entries = & jar tf $apk
if (Get-ChildItem dist -Directory) {throw 'Android assets must be flat'}
foreach ($file in Get-ChildItem dist -File) {
    if ($entries -cnotcontains "assets/$($file.Name)") { throw "Missing packaged asset: $file" }
}
Get-FileHash $apk
