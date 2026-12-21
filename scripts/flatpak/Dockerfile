# Linux tools for assembling Apollo Delta's Flatpak bundles (run by scripts/flatpak.mjs).
FROM ubuntu:24.04
RUN apt-get update && DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends \
      flatpak ca-certificates appstream appstream-compose \
    && rm -rf /var/lib/apt/lists/*
RUN flatpak remote-add --if-not-exists flathub https://dl.flathub.org/repo/flathub.flatpakrepo
COPY build.sh /usr/local/bin/build-flatpak
ENTRYPOINT ["/usr/local/bin/build-flatpak"]
