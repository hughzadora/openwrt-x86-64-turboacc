#!/bin/bash
# Generate the authoritative OpenWrt 25.12 x86-64 configuration seed atomically.
set -euo pipefail

output=.config.seed
tmp=$(mktemp "${output}.XXXXXX")
trap 'rm -f "$tmp"' EXIT

cat >"$tmp" <<'CONFIG_EOF'
# Target: OpenWrt 25.12 x86/64 generic profile.
CONFIG_TARGET_x86=y
CONFIG_TARGET_x86_64=y
CONFIG_TARGET_x86_64_DEVICE_generic=y
CONFIG_ISO_IMAGES=y
CONFIG_VERSION_FILENAMES=y

# LuCI and recovery-friendly baseline.
CONFIG_LUCI_LANG_zh_Hans=y
CONFIG_LUCI_LANG_zh_Hant=y
CONFIG_PACKAGE_luci=y
CONFIG_PACKAGE_luci-app-firewall=y
CONFIG_PACKAGE_luci-app-package-manager=y
CONFIG_PACKAGE_luci-base=y
CONFIG_PACKAGE_luci-compat=y
CONFIG_PACKAGE_luci-i18n-base-zh-cn=y
CONFIG_PACKAGE_luci-i18n-base-zh-tw=y
CONFIG_PACKAGE_luci-i18n-firewall-zh-cn=y
CONFIG_PACKAGE_luci-i18n-package-manager-zh-cn=y
CONFIG_PACKAGE_luci-mod-admin-full=y
CONFIG_PACKAGE_luci-mod-network=y
CONFIG_PACKAGE_luci-mod-status=y
CONFIG_PACKAGE_luci-mod-system=y
CONFIG_PACKAGE_luci-theme-bootstrap=y
CONFIG_PACKAGE_uhttpd=y
CONFIG_PACKAGE_uhttpd-mod-ubus=y

# Requested applications and official OpenWrt service packages.
CONFIG_PACKAGE_luci-app-openclash=y
CONFIG_PACKAGE_luci-app-turboacc=y
CONFIG_PACKAGE_luci-theme-maofan=y
CONFIG_PACKAGE_luci-app-tailscale-community=y
CONFIG_PACKAGE_tailscale=y
CONFIG_PACKAGE_ttyd=y
CONFIG_PACKAGE_luci-app-ttyd=y
CONFIG_PACKAGE_miniupnpd-nftables=y
CONFIG_PACKAGE_luci-app-upnp=y

# TurboACC kernel modules and x86 persistent /var overlay.
CONFIG_PACKAGE_kmod-nft-fullcone=y
CONFIG_PACKAGE_kmod-tcp-bbr=y
CONFIG_TARGET_ROOTFS_PERSIST_VAR=y
CONFIG_EOF

for required in \
  CONFIG_TARGET_x86_64_DEVICE_generic=y \
  CONFIG_PACKAGE_luci-app-openclash=y \
  CONFIG_PACKAGE_luci-app-turboacc=y \
  CONFIG_PACKAGE_luci-theme-maofan=y \
  CONFIG_PACKAGE_luci-app-tailscale-community=y \
  CONFIG_PACKAGE_luci-app-ttyd=y \
  CONFIG_PACKAGE_luci-app-upnp=y; do
  count=$(grep -Fxc "$required" "$tmp" || true)
  [ "$count" -eq 1 ] || { printf 'invalid config seed entry: %s\n' "$required" >&2; exit 1; }
done
mv "$tmp" "$output"
trap - EXIT
