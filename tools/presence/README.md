# Laptop status for /status

Makes the Status page say **Online** while Yousef's laptop is in use, **Away** after 10 minutes
without keyboard or mouse input, and **Offline** when it is asleep or shut down.

- `heartbeat.sh` runs every 7 minutes (launchd, low priority, only while the Mac is awake). It writes
  `{"at": "<UTC time>", "idle": <seconds>}` to a secret Gist with the existing `gh` login.
  Nothing else is sent: no computer name, apps, network or location.
- The site reads the Gist (`src/pages/status.astro`, `presenceGist`) and uses GitHub's own
  `updated_at` as the check-in time. Online = a check-in in the last ~9.5 minutes.

Installed on the laptop (2026-12-04):

- script: `~/Library/Application Support/yousefalsharif-status/heartbeat.sh`
- job: `~/Library/LaunchAgents/me.yousefalsharif.status.plist` (this folder's copy has `__HOME__`
  in place of the home folder)

Install again (from this folder):

    D="$HOME/Library/Application Support/yousefalsharif-status"; mkdir -p "$D"
    cp heartbeat.sh "$D/" && chmod 700 "$D/heartbeat.sh"
    sed "s|__HOME__|$HOME|g" me.yousefalsharif.status.plist > ~/Library/LaunchAgents/me.yousefalsharif.status.plist
    launchctl bootstrap gui/$(id -u) ~/Library/LaunchAgents/me.yousefalsharif.status.plist

Turn it off (the site then shows Offline):

    launchctl bootout gui/$(id -u)/me.yousefalsharif.status
    rm ~/Library/LaunchAgents/me.yousefalsharif.status.plist
