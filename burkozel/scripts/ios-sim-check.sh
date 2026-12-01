#!/usr/bin/env bash
# Runs the iPhone build in a fresh iOS Simulator and saves screenshots:
# the menu, a game against the computer (opened with a bura:// link) and the online lobby.
#   bash scripts/ios-sim-check.sh path/to/App.app out-dir
set -euo pipefail
APP="$1"
OUT="$2"
mkdir -p "$OUT"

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

shot() { sleep "$2"; xcrun simctl io "$UDID" screenshot "$OUT/$1.png"; echo "saved $1"; }

xcrun simctl launch "$UDID" uz.yuter.bura
shot 1-menu 10
xcrun simctl openurl "$UDID" "bura://play?mode=3&ai=easy&start=1&hint=0"
shot 2-game-dealt 8
shot 3-game-playing 10
xcrun simctl openurl "$UDID" "bura://online"
shot 4-online-lobby 15

# the app must still be running (no crash)
xcrun simctl spawn "$UDID" launchctl list | grep -q "uz.yuter.bura" && echo "app is running" || { echo "app is not running"; exit 1; }
