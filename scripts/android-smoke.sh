#!/usr/bin/env bash
# Installs an APK on an emulator, opens it and fails if it crashes or shows no page (used by .github/workflows/android.yml).
# Usage: android-smoke.sh app.apk screenshot.png
set -euo pipefail
apk=$1 shot=$2
pkg=be.dalilak.app.test
image='system-images;android-34;google_apis;x86_64'
sdk=${ANDROID_HOME:?}
export PATH="$sdk/cmdline-tools/latest/bin:$sdk/platform-tools:$sdk/emulator:$PATH"

sudo chmod 666 /dev/kvm
yes | sdkmanager --install emulator platform-tools "$image" >/dev/null || true
export ANDROID_AVD_HOME="${RUNNER_TEMP:-/tmp}/avd"
mkdir -p "$ANDROID_AVD_HOME"
echo no | avdmanager create avd -n smoke -k "$image" -d pixel_6 --force >/dev/null
emulator -avd smoke -no-window -no-audio -no-boot-anim -no-snapshot -gpu swiftshader_indirect >/dev/null 2>&1 &
trap 'adb emu kill >/dev/null 2>&1 || true' EXIT
timeout 300 adb wait-for-device
timeout 300 bash -c 'until [ "$(adb shell getprop sys.boot_completed | tr -d "\r")" = 1 ]; do sleep 3; done'

adb install -r "$apk"
adb logcat -c
adb shell am start -W -n "$pkg/com.dalilak.app.MainActivity"
sleep 40
adb exec-out screencap -p > "$shot"
adb logcat -d > /tmp/logcat.txt
# What happened to the app: its own lines, page errors, and why Android stopped it.
grep -E "Capacitor|chromium: \[|Fatal signal|has died|lowmemorykiller|am_kill|Force finishing|Killing .*$pkg|ANR in|$pkg" /tmp/logcat.txt \
  | grep -v AppWidgetServiceImpl | cut -c1-300 | tail -120 || true
if grep -A15 'FATAL EXCEPTION' /tmp/logcat.txt; then echo '::error::The app crashed.'; exit 1; fi
adb shell pidof "$pkg" >/dev/null || { echo '::error::The app is not running.'; exit 1; }
# The page text is visible to the accessibility tree once the web code has started.
adb shell uiautomator dump /sdcard/ui.xml >/dev/null
adb shell cat /sdcard/ui.xml > /tmp/ui.xml
grep -q 'دليلك' /tmp/ui.xml || { echo '::error::The app opened but shows no page.'; exit 1; }
echo 'App opened without a crash.'
