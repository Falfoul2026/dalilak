#!/usr/bin/env bash
# Installs an APK on an emulator, opens it and fails if it crashes or shows no page (used by .github/workflows/android.yml).
# Usage: android-smoke.sh app.apk screenshot.png
set -euo pipefail
apk=$1 shot=$2
pkg=be.dalilak.app.test
# Plain Android, without Google Play services: on a fresh emulator those update themselves a minute after the start,
# and Android then kills every app that has used their font provider (AppCompat's emoji support does).
image='system-images;android-34;default;x86_64'
sdk=${ANDROID_HOME:?}
export PATH="$sdk/cmdline-tools/latest/bin:$sdk/platform-tools:$sdk/emulator:$PATH"

sudo chmod 666 /dev/kvm
yes | sdkmanager --install emulator platform-tools "$image" >/dev/null || true
export ANDROID_AVD_HOME="${RUNNER_TEMP:-/tmp}/avd"
mkdir -p "$ANDROID_AVD_HOME"
echo no | avdmanager create avd -n smoke -k "$image" -d pixel_6 --force >/dev/null
emulator -avd smoke -no-window -no-audio -no-boot-anim -no-snapshot -memory 4096 -gpu swiftshader_indirect >/dev/null 2>&1 &
trap 'adb emu kill >/dev/null 2>&1 || true' EXIT
timeout 300 adb wait-for-device
timeout 300 bash -c 'until [ "$(adb shell getprop sys.boot_completed | tr -d "\r")" = 1 ]; do sleep 3; done'

adb install -r "$apk"

report() { # the app's own lines, page errors, and why Android stopped it
  adb logcat -d > /tmp/logcat.txt
  grep -E "Capacitor|chromium: \[(ERROR:console|INFO:CONSOLE)|Fatal signal|has died|lowmemorykiller: Kill|lmkd.*kill|Force finishing|Killing .*$pkg|ANR in|FATAL EXCEPTION" -A3 /tmp/logcat.txt \
    | cut -c1-300 | tail -100 || true
}
fail() { report; adb exec-out screencap -p > "$shot" || true; echo "::error::$1"; exit 1; }
screen_text() { adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1 && adb shell cat /sdcard/ui.xml || true; }

# Three cold starts: a crash that happens only sometimes should show here.
for try in 1 2 3; do
  adb logcat -c
  adb shell am force-stop "$pkg"
  adb shell am start -W -n "$pkg/com.dalilak.app.MainActivity" | grep -E 'Status|TotalTime'
  shown=
  for _ in $(seq 15); do
    sleep 2
    screen_text > /tmp/ui.xml
    if grep -q 'text="[^"]*برونو' /tmp/ui.xml; then shown=1; break; fi
  done
  [ -n "$shown" ] || fail "Start $try: the app shows no page."
  sleep 5
  adb shell pidof "$pkg" >/dev/null || fail "Start $try: the app stopped by itself."
done

# Close the welcome screen and check the home page behind it.
bounds=$(grep -o '<node[^>]*يلا نبل[^>]*>' /tmp/ui.xml | grep -o 'bounds="[^"]*"' | head -1 | grep -oE '[0-9]+' | tr '\n' ' ' || true)
if [ -n "$bounds" ]; then
  read -r x1 y1 x2 y2 <<<"$bounds"
  adb shell input tap $(((x1 + x2) / 2)) $(((y1 + y2) / 2))
  sleep 6
fi
adb shell pidof "$pkg" >/dev/null || fail 'The app stopped after the welcome screen.'
adb exec-out screencap -p > "$shot"
report
grep -q 'FATAL EXCEPTION' /tmp/logcat.txt && fail 'The app crashed.'
echo 'App opened three times without a crash.'
