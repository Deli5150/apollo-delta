#!/bin/sh
# Inside the container: assembles the Flatpak from the prebuilt app in /work/stage and writes the
# bundle to /out. Nothing runs inside a Flatpak sandbox (so no bubblewrap), which is why an
# x86_64 bundle can be made on an ARM computer: the steps only copy files and commit them.
# /var/lib/flatpak is a Docker volume, so the runtimes are downloaded once.
set -eu
ARCH="$1"
OUT="$2"
ID=app.apollodelta.reddit
RV=25.08
flatpak install -y --noninteractive --no-related --arch="$ARCH" flathub \
  "runtime/org.freedesktop.Platform/$ARCH/$RV" "runtime/org.freedesktop.Sdk/$ARCH/$RV" "app/org.electronjs.Electron2.BaseApp/$ARCH/$RV"

# Work on the container's own disk: OSTree wants Linux file ownership and permissions.
rm -rf /tmp/w && cp -a /work /tmp/w && cd /tmp/w
# The Electron BaseApp brings zypak (Chromium's sandbox inside Flatpak) and the libraries Electron needs.
flatpak build-init --arch="$ARCH" --base=org.electronjs.Electron2.BaseApp --base-version="$RV" \
  build "$ID" org.freedesktop.Sdk org.freedesktop.Platform "$RV"
F=build/files
mkdir -p "$F/lib"
cp -a stage/app "$F/lib/apollo-delta"
rm -f "$F/lib/apollo-delta/chrome-sandbox"
install -Dm755 stage/apollo-delta.sh "$F/bin/apollo-delta"
install -Dm644 stage/$ID.desktop "$F/share/applications/$ID.desktop"
install -Dm644 stage/$ID.metainfo.xml "$F/share/metainfo/$ID.metainfo.xml"
for s in 512 256 128; do install -Dm644 "stage/icon-$s.png" "$F/share/icons/hicolor/${s}x$s/apps/$ID.png"; done
appstreamcli validate --no-net --explain "$F/share/metainfo/$ID.metainfo.xml" || true
# Software centres read this when installing the bundle.
appstreamcli compose --prefix=/ --origin="$ID" --result-root="$F" --data-dir="$F/share/app-info/xmls" "$F" >/dev/null || true

flatpak build-finish build --command=apollo-delta $(grep -v '^#' permissions)
flatpak build-export --arch="$ARCH" repo build
# --runtime-repo lets `flatpak install` fetch the runtime from Flathub when the computer lacks it.
flatpak build-bundle --arch="$ARCH" --runtime-repo=https://dl.flathub.org/repo/flathub.flatpakrepo repo "/out/$OUT" "$ID"
echo "Built /out/$OUT"
