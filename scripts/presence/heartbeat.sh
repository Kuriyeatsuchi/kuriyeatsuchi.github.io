#!/bin/zsh
# Laptop status for yousefalsharif.me/status.
# Every 7 minutes (launchd: ~/Library/LaunchAgents/me.yousefalsharif.status.plist) this writes two
# things to a secret GitHub Gist: the current time, and seconds since the last keyboard/mouse input.
# Nothing else: no computer name, apps, network or location. Runs only while the Mac is awake;
# asleep or shut down, it stops, and the site shows "Offline". Uses the existing `gh` login.
# Remove: launchctl bootout gui/$(id -u)/me.yousefalsharif.status; rm ~/Library/LaunchAgents/me.yousefalsharif.status.plist
set -u
GIST=1d51b5eebf11fbcf47fac5ea8051a30a
idle=$(/usr/sbin/ioreg -c IOHIDSystem | /usr/bin/awk '/HIDIdleTime/ {print int($NF/1000000000); exit}')
[[ "$idle" == <-> ]] || idle=0
now=$(/bin/date -u +%Y-%m-%dT%H:%M:%SZ)
/opt/homebrew/bin/gh api --method PATCH "/gists/$GIST" \
  -f "files[status.json][content]={\"at\":\"$now\",\"idle\":$idle}" >/dev/null 2>&1 || true
