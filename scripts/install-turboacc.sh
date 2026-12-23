#!/bin/sh
# Install the reviewed, repository-vendored TurboACC overlay into a disposable build tree.
# Usage: scripts/install-turboacc.sh REPOSITORY_ROOT OPENWRT_SOURCE_DIR
set -eu

[ "$#" -eq 2 ] || {
  printf 'Usage: scripts/install-turboacc.sh REPOSITORY_ROOT OPENWRT_SOURCE_DIR\n' >&2
  exit 2
}

ROOT=$(realpath "$1")
SOURCE_DIR=$(realpath "$2")
OVERLAY="$ROOT/patches/turboacc/files"
case "$SOURCE_DIR" in
  "$ROOT"/build/*) ;;
  *) printf 'FAIL: refusing to modify source outside repository build/: %s\n' "$SOURCE_DIR" >&2; exit 1 ;;
esac

[ -d "$SOURCE_DIR/target/linux/generic" ] || {
  printf 'FAIL: not an OpenWrt source tree: %s\n' "$SOURCE_DIR" >&2
  exit 1
}
[ -d "$OVERLAY/package/turboacc" ] || {
  printf 'FAIL: vendored TurboACC overlay missing: %s\n' "$OVERLAY" >&2
  exit 1
}
[ -f "$OVERLAY/target/linux/generic/hack-6.18/952-add-net-conntrack-events-support-multiple-registrant.patch" ] || {
  printf 'FAIL: required kernel 6.18 integration patch missing\n' >&2
  exit 1
}

cp -a "$OVERLAY/." "$SOURCE_DIR/"

CONFIG_FILE="$SOURCE_DIR/target/linux/generic/config-6.18"
[ -f "$CONFIG_FILE" ] || {
  printf 'FAIL: expected kernel config file missing: %s\n' "$CONFIG_FILE" >&2
  exit 1
}
if ! grep -q '^CONFIG_SHORTCUT_FE=y$' "$CONFIG_FILE" && ! grep -q '^# CONFIG_SHORTCUT_FE is not set$' "$CONFIG_FILE"; then
  printf '%s\n' '# CONFIG_SHORTCUT_FE is not set' >> "$CONFIG_FILE"
fi

for f in \
  package/turboacc/luci-app-turboacc/Makefile \
  package/turboacc/fullconenat/Makefile \
  package/turboacc/fullconenat-nft/Makefile \
  package/turboacc/shortcut-fe/shortcut-fe/Makefile \
  package/libs/libnftnl/patches/001-libnftnl-add-fullcone-expression-support.patch \
  package/network/utils/nftables/patches/100-nftables-add-fullcone-expression-support.patch
do
  [ -f "$SOURCE_DIR/$f" ] || {
    printf 'FAIL: vendored integration did not install: %s\n' "$f" >&2
    exit 1
  }
done

grep -q '^PKG_FIXUP:=autoreconf$' "$SOURCE_DIR/package/libs/libnftnl/Makefile" || {
  printf 'FAIL: libnftnl autoreconf fixup missing after integration\n' >&2
  exit 1
}
grep -q '^PKG_FIXUP:=autoreconf$' "$SOURCE_DIR/package/network/utils/nftables/Makefile" || {
  printf 'FAIL: nftables autoreconf fixup missing after integration\n' >&2
  exit 1
}
printf 'ok: installed vendored TurboACC integration overlay\n'
