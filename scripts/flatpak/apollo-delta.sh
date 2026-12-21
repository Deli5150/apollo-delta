#!/bin/sh
# Starts Apollo Delta inside the Flatpak. CHROME_DESKTOP gives its windows the Wayland app id
# app.apollodelta.reddit (the desktop file's name); on X11 they match by StartupWMClass=apollo-delta.
export TMPDIR="$XDG_RUNTIME_DIR/app/$FLATPAK_ID"
export CHROME_DESKTOP=app.apollodelta.reddit.desktop
exec zypak-wrapper /app/lib/apollo-delta/apollo-delta "$@"
