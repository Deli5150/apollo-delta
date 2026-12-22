#!/bin/sh
# Starts Apollo Delta inside the Flatpak.
#
# It runs through X11 (XWayland on a Wayland desktop) by default: Electron's native Wayland mode
# still leaves some desktops/GPU drivers (seen on Bazzite) without a window. APOLLO_DELTA_WAYLAND=1
# (flatpak override --user --env=APOLLO_DELTA_WAYLAND=1 app.apollodelta.reddit) tries native Wayland.
# CHROME_DESKTOP ties the windows to app.apollodelta.reddit.desktop; on X11 they also match by
# StartupWMClass=apollo-delta.
export TMPDIR="$XDG_RUNTIME_DIR/app/$FLATPAK_ID"
export CHROME_DESKTOP=app.apollodelta.reddit.desktop
# Only when the X server's socket is really there; otherwise Electron picks (Wayland or X11) itself.
n="${DISPLAY#*:}"
n="${n%%.*}"
if [ -n "${DISPLAY:-}" ] && [ -S "/tmp/.X11-unix/X$n" ] && [ -z "${APOLLO_DELTA_WAYLAND:-}" ]; then
  set -- --ozone-platform=x11 "$@"
fi
exec zypak-wrapper /app/lib/apollo-delta/apollo-delta "$@"
