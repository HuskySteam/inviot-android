#!/usr/bin/env bash
# Builds build/InvIoT.apk with the Android SDK command-line tools (no Gradle).
# Run from Git Bash:  bash build.sh
set -euo pipefail
cd "$(dirname "$0")"

SDK="${ANDROID_HOME:-$LOCALAPPDATA/Android/Sdk}"
BT="$SDK/build-tools/${BUILD_TOOLS:-36.0.0}"
ANDROID_JAR="$SDK/platforms/${PLATFORM:-android-36.1}/android.jar"
export JAVA_HOME="${JAVA_HOME:-C:/Program Files/Android/Android Studio/jbr}"
JBIN="$JAVA_HOME/bin"

VERSION_NAME="2.19-m6"   # 2.19 is the version the original web code reports
VERSION_CODE=6
KEYSTORE="signing.keystore"
KEYPASS="inviot-local"

rm -rf build
mkdir -p build/assets build/classes build/dex

# Web pages: the originals, with the engine stand-in put in front of api.js.
cp -r widget build/assets/widget
cat shim/uzshim.js widget/script/api.js > build/assets/widget/script/api.js

"$BT/aapt2.exe" compile --dir res -o build/res.zip
"$BT/aapt2.exe" link -o build/unaligned.apk -I "$ANDROID_JAR" \
    --manifest AndroidManifest.xml \
    --min-sdk-version 24 --target-sdk-version 36 \
    --version-code "$VERSION_CODE" --version-name "$VERSION_NAME" \
    build/res.zip

"$JBIN/javac" -source 8 -target 8 -Xlint:-options -bootclasspath "$ANDROID_JAR" \
    -classpath "$BT/core-lambda-stubs.jar" \
    -d build/classes $(find src -name '*.java')
"$BT/d8.bat" --release --min-api 24 --lib "$ANDROID_JAR" --output build/dex \
    $(find build/classes -name '*.class')
(cd build/dex && "$BT/aapt.exe" add ../unaligned.apk classes.dex > /dev/null)
# "aapt2 link -A" on Windows writes backslashes into the asset names, and
# Android then cannot find the pages. Add them by name, with forward slashes.
(cd build && find assets -type f -print0 | xargs -0 "$BT/aapt.exe" add unaligned.apk > /dev/null)

"$BT/zipalign.exe" -f -P 16 4 build/unaligned.apk build/aligned.apk

# One signing key for every build, so later builds install over earlier ones.
if [ ! -f "$KEYSTORE" ]; then
    "$JBIN/keytool" -genkeypair -keystore "$KEYSTORE" -storepass "$KEYPASS" -keypass "$KEYPASS" \
        -alias inviot -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=InvIoT local build"
fi
"$BT/apksigner.bat" sign --ks "$KEYSTORE" --ks-pass "pass:$KEYPASS" --out build/InvIoT.apk build/aligned.apk
"$BT/apksigner.bat" verify build/InvIoT.apk
rm -f build/unaligned.apk build/aligned.apk build/InvIoT.apk.idsig
echo "Built $(pwd)/build/InvIoT.apk"
