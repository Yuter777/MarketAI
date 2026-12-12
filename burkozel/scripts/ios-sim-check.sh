#!/usr/bin/env bash
# Runs the iPhone build in a fresh iOS Simulator: starts it once (screenshot of the
# first screen), then a UI test (ios-uitest/) plays it with real taps and a drag —
# a game against the computer, then the online lobby — saving screenshots.
#   bash scripts/ios-sim-check.sh path/to/App.app out-dir
set -euo pipefail
APP="$1"
OUT="$(mkdir -p "$2" && cd "$2" && pwd)"

RUNTIME=$(xcrun simctl list runtimes -j | python3 -c "
import json, sys
rs = [r for r in json.load(sys.stdin)['runtimes'] if r.get('isAvailable') and r.get('platform') == 'iOS']
rs.sort(key=lambda r: [int(x) for x in r['version'].split('.')])
print(rs[-1]['identifier'])")
DEVTYPE=$(xcrun simctl list devicetypes -j | python3 -c "
import json, re, sys
ds = [d for d in json.load(sys.stdin)['devicetypes'] if re.fullmatch(r'iPhone \d+', d['name'])]
ds.sort(key=lambda d: int(d['name'].split()[1]))
print(ds[-1]['identifier'])")
echo "runtime: $RUNTIME  device: $DEVTYPE"

UDID=$(xcrun simctl create bura-check "$DEVTYPE" "$RUNTIME")
xcrun simctl boot "$UDID"
xcrun simctl bootstatus "$UDID" -b
xcrun simctl install "$UDID" "$APP"

# 1) plain start: the app opens and shows its menu
xcrun simctl launch "$UDID" uz.yuter.bura
sleep 10
xcrun simctl io "$UDID" screenshot "$OUT/0-first-start.png"
xcrun simctl spawn "$UDID" launchctl list | grep -q "uz.yuter.bura" && echo "app is running" || { echo "app is not running"; exit 1; }
xcrun simctl terminate "$UDID" uz.yuter.bura || true

# 2) the UI test: real taps through a game and into the online lobby.
# On a busy CI runner XCUITest can time out starting the app right after the
# simulator boots ("Timed out attempting to launch app"), though the app itself
# started fine in step 1. A failed test gets one more try; two failures still fail.
(cd ios-uitest && xcodegen generate --quiet)
rm -rf build/uitest.xcresult
set +e
TEST_RUNNER_SCREENS_DIR="$OUT" xcodebuild test \
  -project ios-uitest/BuraUITests.xcodeproj -scheme BuraUITests \
  -destination "platform=iOS Simulator,id=$UDID" \
  -retry-tests-on-failure -test-iterations 2 \
  -resultBundlePath build/uitest.xcresult > build/uitest.log 2>&1
STATUS=$?
set -e
grep -E "screenshot:|Test Case|error:|XCTAssert|\*\* TEST" build/uitest.log || tail -60 build/uitest.log

# screenshots kept in the test report too (in case the simulator could not write them out)
xcrun xcresulttool export attachments --path build/uitest.xcresult --output-path "$OUT/report" >/dev/null 2>&1 || true
ls -la "$OUT" "$OUT/report" 2>/dev/null || true
exit "$STATUS"
