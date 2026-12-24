#!/bin/sh
# Install the reviewed TurboACC overlay matched to OpenWrt package/kernel versions.
# Usage: scripts/install-turboacc.sh REPOSITORY_ROOT OPENWRT_SOURCE_DIR
set -eu

[ "$#" -eq 2 ] || {
  printf 'Usage: scripts/install-turboacc.sh REPOSITORY_ROOT OPENWRT_SOURCE_DIR\n' >&2
  exit 2
}

ROOT=$(realpath "$1")
SOURCE_DIR=$(realpath "$2")
OVERLAY="$ROOT/patches/turboacc/stable-25.12/files"
case "$SOURCE_DIR" in
  "$ROOT"/build/*) ;;
  *) printf 'FAIL: refusing to modify source outside repository build/: %s\n' "$SOURCE_DIR" >&2; exit 1 ;;
esac
KERNEL_FILE="$SOURCE_DIR/include/kernel-6.12"
[ -f "$KERNEL_FILE" ] || KERNEL_FILE="$SOURCE_DIR/target/linux/generic/kernel-6.12"
[ -f "$KERNEL_FILE" ] || {
  printf 'FAIL: expected OpenWrt 25.12 kernel metadata is missing\n' >&2
  exit 1
}
[ -d "$OVERLAY/package/turboacc" ] || {
  printf 'FAIL: stable TurboACC overlay missing: %s\n' "$OVERLAY" >&2
  exit 1
}

kernel_patch=$(sed -n 's/^LINUX_VERSION-6\.12 *= *//p' "$KERNEL_FILE" | tr -d '[:space:]')
kernel_version="6.12${kernel_patch}"
mkdir -p "$SOURCE_DIR/target/linux/generic/hack-6.12" "$SOURCE_DIR/target/linux/generic/pending-6.12"
cp -a "$OVERLAY/target/linux/generic/hack-6.12/." "$SOURCE_DIR/target/linux/generic/hack-6.12/"
cp -a "$OVERLAY/target/linux/generic/pending-6.12/." "$SOURCE_DIR/target/linux/generic/pending-6.12/"

best_kernel_dir=
for candidate in "$OVERLAY"/target/linux/generic/hack-6.12.*; do
  [ -d "$candidate" ] || continue
  candidate_version=${candidate##*/hack-}
  [ "$(printf '%s\n%s\n' "$candidate_version" "$kernel_version" | sort -V | head -n1)" = "$candidate_version" ] || continue
  if [ -z "$best_kernel_dir" ] || [ "$(printf '%s\n%s\n' "${best_kernel_dir##*/hack-}" "$candidate_version" | sort -V | tail -n1)" = "$candidate_version" ]; then
    best_kernel_dir=$candidate
  fi
done
if [ -n "$best_kernel_dir" ]; then
  cp -a "$best_kernel_dir/." "$SOURCE_DIR/target/linux/generic/hack-6.12/"
fi

mkdir -p "$SOURCE_DIR/package/turboacc"
cp -a "$OVERLAY/package/turboacc/." "$SOURCE_DIR/package/turboacc/"
for entry in \
  'package/network/config/firewall:package/network/config/firewall' \
  'package/network/config/firewall4:package/network/config/firewall4' \
  'package/network/utils/iptables:package/network/utils/iptables' \
  'package/network/utils/nftables:package/network/utils/nftables' \
  'package/libs/libnftnl:package/libs/libnftnl'
do
  overlay_rel=${entry%%:*}
  source_rel=${entry#*:}
  [ -d "$OVERLAY/$overlay_rel/patches" ] || continue
  mkdir -p "$SOURCE_DIR/$source_rel/patches"
  cp -a "$OVERLAY/$overlay_rel/patches/." "$SOURCE_DIR/$source_rel/patches/"
  for candidate in "$OVERLAY/$overlay_rel"/patches-*; do
    [ -d "$candidate" ] || continue
    candidate_version=${candidate##*/patches-}
    case "$source_rel" in
      package/network/config/firewall4) version_key=PKG_SOURCE_DATE ;;
      *) version_key=PKG_VERSION ;;
    esac
    package_version=$(sed -n "s/^${version_key}:=//p" "$SOURCE_DIR/$source_rel/Makefile" | head -n1 | tr -d '[:space:]')
    [ -n "$package_version" ] || {
      printf 'FAIL: %s missing %s for versioned TurboACC patch selection\n' "$source_rel" "$version_key" >&2
      exit 1
    }
    [ "$(printf '%s\n%s\n' "$candidate_version" "$package_version" | sort -V | head -n1)" = "$candidate_version" ] || continue
    selected_version=${selected_version:-}
    if [ -z "$selected_version" ] || [ "$(printf '%s\n%s\n' "$selected_version" "$candidate_version" | sort -V | tail -n1)" = "$candidate_version" ]; then
      selected_candidate=$candidate
      selected_version=$candidate_version
    fi
  done
  if [ -n "${selected_candidate:-}" ]; then
    cp -a "$selected_candidate/." "$SOURCE_DIR/$source_rel/patches/"
  fi
  unset selected_candidate selected_version
  if [ "$source_rel" = package/libs/libnftnl ] || [ "$source_rel" = package/network/utils/nftables ]; then
    if ! grep -q '^PKG_FIXUP:=.*autoreconf' "$SOURCE_DIR/$source_rel/Makefile"; then
      sed -i "/^include \$(INCLUDE_DIR)\\/package.mk/i PKG_FIXUP:=autoreconf" "$SOURCE_DIR/$source_rel/Makefile"
    fi
  fi
done

CONFIG_FILE="$SOURCE_DIR/target/linux/generic/config-6.12"
[ -f "$CONFIG_FILE" ] || {
  printf 'FAIL: expected kernel config file missing: %s\n' "$CONFIG_FILE" >&2
  exit 1
}
grep -q '^CONFIG_SHORTCUT_FE\|^# CONFIG_SHORTCUT_FE is not set$' "$CONFIG_FILE" || \
  printf '%s\n' '# CONFIG_SHORTCUT_FE is not set' >> "$CONFIG_FILE"

for f in \
  package/turboacc/luci-app-turboacc/Makefile \
  package/turboacc/fullconenat/Makefile \
  package/turboacc/fullconenat-nft/Makefile \
  package/turboacc/shortcut-fe/shortcut-fe/Makefile \
  target/linux/generic/hack-6.12/952-add-net-conntrack-events-support-multiple-registrant.patch \
  package/libs/libnftnl/patches/001-libnftnl-add-fullcone-expression-support.patch \
  package/network/utils/nftables/patches/100-nftables-add-fullcone-expression-support.patch
do
  [ -f "$SOURCE_DIR/$f" ] || {
    printf 'FAIL: vendored integration did not install: %s\n' "$f" >&2
    exit 1
  }
done
# Mark only boots that generate network configuration from scratch.
generator="$SOURCE_DIR/package/base-files/files/bin/config_generate"
grep -Fxq 'if [ ! -s /etc/config/network ]; then' "$generator" || exit 1
mkdir -p "$SOURCE_DIR/files/bin" "$SOURCE_DIR/files/etc/uci-defaults"
sed '/^if \[ ! -s \/etc\/config\/network \]; then$/a\
  touch /tmp/router-new-network' "$generator" > "$SOURCE_DIR/files/bin/config_generate"
chmod 0755 "$SOURCE_DIR/files/bin/config_generate"
# Reused overlays can still contain the retired, unguarded network default.
rm -f "$SOURCE_DIR/files/etc/uci-defaults/98-net-autodetect"
for defaults in 97-package-mirror 99-router-services 99-router-side-router; do
  install -m 0755 "$ROOT/patches/defaults/$defaults" "$SOURCE_DIR/files/etc/uci-defaults/$defaults"
done
# The inherited service defaults would otherwise re-enable UPnP on upgrade.
sed -i '2i [ -f /tmp/router-new-network ] || exit 0' "$SOURCE_DIR/files/etc/uci-defaults/99-router-services"
printf 'ok: installed TurboACC for kernel %s; package versions were matched without replacing upstream Makefiles\n' "$kernel_version"
