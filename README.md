# OpenWrt x86-64 TurboACC

[![Latest release](https://img.shields.io/github/v/release/hughzadora/openwrt-x86-64-turboacc)](https://github.com/hughzadora/openwrt-x86-64-turboacc/releases/latest)
[![OpenWrt 25.12](https://img.shields.io/badge/OpenWrt-25.12-0075A8)](https://openwrt.org/)
[![GPL-2.0-only](https://img.shields.io/badge/license-GPL--2.0--only-555)](LICENSE)

A custom OpenWrt 25.12 firmware for generic x86-64 PCs and appliances, built
directly from the OpenWrt source tree at tag `v25.12.7` and enriched with
OpenClash, TurboACC (fullcone NAT, shortcut-fe, BBR), the Bootstrap LuCI theme,
Tailscale Community, ttyd and UPnP.

This repository **is** the OpenWrt source tree, forked from
`openwrt/openwrt` branch `openwrt-25.12` and pinned at tag `v25.12.7`
(commit `9b2171e9c`). Only a small set of extra packages, patches and first-boot
defaults are owned by this repository; everything else is upstream OpenWrt.

[简体中文](README.zh-CN.md) · [AGENTS.md](AGENTS.md) · [License](LICENSE)

## Contents

- [Identity and attribution](#identity-and-attribution)
- [Supported features and platforms](#supported-features-and-platforms)
- [Download and install](#download-and-install)
- [Continuous integration and releases](#continuous-integration-and-releases)
- [Proxmox VE](#proxmox-ve)
- [First boot](#first-boot)
- [Build firmware](#build-firmware)
- [Outputs](#outputs)
- [Troubleshooting and recovery](#troubleshooting-and-recovery)
- [License](#license)
- [Acknowledgments](#acknowledgments)

## Identity and attribution

This repository's identity is a custom firmware product: a pinned OpenWrt 25.12
stable build for generic x86-64. It is built on upstream OpenWrt. Upstream
OpenWrt remains the upstream Linux operating system and build system this tree
forks; repository-owned material (extra packages, fullcone/kernel patches,
first-boot defaults, this portal) is licensed separately under GPL-2.0-only and
does not relicense third-party components.

## Supported features and platforms

- **Platform:** generic x86-64 (BIOS and UEFI).
- **Virtualization:** Proxmox VE side-router topology; one VirtIO LAN uplink that receives its address from upstream DHCP.
- **Packages:** OpenClash with a pinned Meta core, TurboACC (fullcone NAT,
  shortcut-fe, BBR), Bootstrap LuCI theme, Tailscale Community, ttyd, UPnP
  (`miniupnpd-nftables`) and QEMU Guest Agent (`qemu-ga`).

## Download and install

### 1. Choose the right image

Download files from one entry on the [Releases
page](https://github.com/hughzadora/openwrt-x86-64-turboacc/releases); do not
mix versions. The supported target is generic x86-64. This does not guarantee
support for every PC's network adapters, storage controller, firmware or other
hardware.

| Boot mode | Whole disk | Bootable media |
| --------- | ---------- | -------------- |
| BIOS or PVE with SeaBIOS | `...-squashfs-combined.img.gz` | `...-generic-image.iso` |
| UEFI | `...-squashfs-combined-efi.img.gz` | `...-generic-image-efi.iso` |

A `combined` image is written to a whole disk. An ISO is bootable media; this
repository does not provide a universal installer workflow for every device. Do
not write a kernel `.bin`, package `.apk` or manifest file as if it were a
complete disk image.

### 2. Verify the download

Keep the release assets together in one directory, including `SHA256SUMS.txt`.
Verify all listed files there:

```sh
sha256sum --check SHA256SUMS.txt
```

To verify only the image you plan to use, compare its locally calculated digest
with the matching filename in the release's checksum file:

```sh
sha256sum openwrt-25.12.7-x86-64-generic-squashfs-combined.img.gz
```

A matching digest confirms file integrity. It does not confirm hardware
compatibility or successful boot.

## Continuous integration and releases

GitHub Actions runs patch-whitespace and repository-owned shell syntax checks
for pull requests and pushes to `main`. Firmware builds remain owner-driven with
the OpenWrt build system and the owner's local `.config`; GitHub-hosted jobs do
not select a different configuration or build unrelated OpenWrt targets.

After a tested source commit is merged, the owner publishes the matching `v*`
tag and uploads the firmware images, manifest, and `SHA256SUMS.txt` generated
from that exact source commit. Release uploads are manual so the published
binary is the artifact that was built and verified, not a separate hosted
rebuild.

**Using a VM?** Skip the physical disk steps and follow [Proxmox VE](#proxmox-ve).

### 3. Prepare the target

Before writing anything:

1. Back up files and configuration from the destination disk. Writing a combined
   image replaces its partition table and contents.
2. Prepare recovery media or keep the old, known-good system disk available.
3. Confirm whether the machine boots in BIOS or UEFI mode.
4. Disconnect other disks if you could confuse them with the destination.

### 4. Write a combined disk image

On Linux, list disks by model and size, then identify the **whole destination
disk**. Unmount its partitions first. The example below is destructive: replace
`/dev/sdX` only after checking the output of `lsblk`.

```sh
lsblk -o NAME,SIZE,MODEL,TRAN,MOUNTPOINTS
gzip -dc openwrt-25.12.7-x86-64-generic-squashfs-combined.img.gz | sudo dd of=/dev/sdX bs=16M status=progress conv=fsync
```

For UEFI, use the filename ending in `-efi.img.gz`. Use the whole disk such as
`/dev/sdX` or `/dev/nvme0n1`, not a partition such as `/dev/sdX1` or
`/dev/nvme0n1p1`. Check the destination again before pressing Enter; `dd` does
not ask for confirmation.

### 5. Boot an ISO

Write the ISO to a separate USB device using an image-writing utility. Choose
that USB device from the firmware boot menu and confirm how OpenWrt's ISO mode
behaves on your hardware before writing to an internal disk. Keep the original
disk unchanged until the recovery route is known to work. BIOS systems use the
non-`efi` ISO; UEFI systems use the `-efi.iso` file.

## Proxmox VE

On PVE, create a generic x86-64 VM with one VirtIO network interface attached
to the bridge that reaches your existing router LAN. The first-boot side-router
default keeps only `eth0` in `br-lan`, disables DHCP/RA/DHCPv6/NDP services, and
changes `lan` to a DHCP client. Connect downstream networks through your own
routing or VLAN setup after first boot; the image does not create a second
virtual LAN bridge.

Attach the combined image as the VM disk, choose SeaBIOS (or OVMF for UEFI), and
boot. If you use an ISO instead, pick the non-`efi` ISO on SeaBIOS and the
`-efi.iso` on OVMF.

```text
physical router LAN
        |
        +-- PVE bridge (vmbr0)
                  |
                  +-- VM eth0 / br-lan (DHCP client)
```

## First boot

On a fresh install, the side-router defaults make `br-lan` a DHCP client on
`eth0`; the address is assigned by your upstream DHCP server. Find the lease in
your router or DHCP server, then log in as `root` over SSH or open LuCI at that
address. Set a root password before exposing management services beyond a
trusted LAN.

The defaults installed by `package/base-files/files/etc/uci-defaults/` run only
when the new-network marker is present. They enable ttyd on LAN,
point the package feeds at a mirror, and configure the LAN DHCP client. The
side-router defaults disable UPnP. On an
upgrade that keeps the existing network configuration these defaults are not
reapplied, so nothing overwrites your configuration.

## Build firmware

This repository **is** the OpenWrt source tree, forked from
`openwrt/openwrt` branch `openwrt-25.12` and pinned at tag `v25.12.7`
(`9b2171e9c`). There is no wrapper script around the build — you use the
traditional OpenWrt flow yourself, one step at a time, in `make menuconfig`
where you choose the packages.

Host requirements are the standard OpenWrt ones (`build-essential`, `clang`,
`flex`, `bison`, `gawk`, `git`, `libncurses-dev`, `libssl-dev`,
`python3-setuptools`, `rsync`, `swig`, `unzip`, `zlib1g-dev`) plus `autoconf`,
`automake` and `libtool`, which the rebased `libnftnl` and `nftables` sources
need to regenerate their build files.

```sh
git clone https://github.com/hughzadora/openwrt-x86-64-turboacc.git
cd openwrt-x86-64-turboacc

# 1. Third-party package feeds, pinned by feeds.conf.default.
./scripts/feeds update -a

# 2. Install the packages that live in feeds, not in this tree.
./scripts/feeds install -p luci luci-app-tailscale-community luci-app-ttyd luci-app-upnp
./scripts/feeds install -p packages tailscale ttyd miniupnpd-nftables qemu-ga
./scripts/feeds install -p small_package luci-app-openclash

# 3. Configure. This is where you choose the packages.
make menuconfig

# 4. Build.
make -j"$(nproc)"
```

`make menuconfig` choices:

- **Target System:** `x86`, **Subtarget:** `64` (`x86_64`), **Target Profile:** `Generic`.
- **LuCI:** `luci` collection, `luci-i18n-base-zh-cn` and
  each `luci-i18n-<app>-zh-cn` for the applications you keep. A LuCI without
  theme and translations is a half-finished LuCI.
- **Applications:** `luci-app-openclash` (from the pinned `small_package`
  feed), `luci-app-turboacc`, `kmod-nft-fullcone`, `kmod-tcp-bbr`,
  `luci-app-tailscale-community`, `tailscale`, `luci-app-ttyd`, `ttyd`,
  `luci-app-upnp`, `miniupnpd-nftables`, and `qemu-ga` for QEMU/PVE guest
  integration. The x86/64 target selects the pinned Meta `amd64-v1` core by
  default at `/etc/openclash/core/clash_meta`; LuCI can update it online. The
  package includes the GPL-3.0 license and records the upstream source revision.
  A new-network first boot enables `qemu-ga`; communication requires a QEMU
  guest agent channel. In Proxmox VE, enable the VM Guest Agent option.

The images land in `bin/targets/x86/64/`:

```
openwrt-25.12.7-x86-64-generic-squashfs-combined.img.gz
openwrt-25.12.7-x86-64-generic-squashfs-combined-efi.img.gz
openwrt-25.12.7-x86-64-generic-image.iso
openwrt-25.12.7-x86-64-generic-image-efi.iso
openwrt-25.12.7-x86-64-generic.manifest
```

A `.config` file exists at the repository root after you run `make menuconfig`;
it is generated by the Owner and is **not committed** to this repository (it is
gitignored). Linking it as a committed file is therefore not accurate; see
AGENTS.md for the repository-owned allowlist.

To update upstream, fetch `upstream/openwrt-25.12`, merge it, then re-check
every patch set in AGENTS.md before rebuilding.

## Outputs

Release assets are built and verified locally by the Owner, then manually
uploaded to the GitHub Release for the matching `v*` tag: images plus
`SHA256SUMS.txt`. GitHub Actions runs repository checks only. The manifest lists
every package baked into the image, so you can verify what was actually selected.

## Troubleshooting and recovery

- **Image does not boot:** confirm BIOS vs UEFI matches the image flavor, and
  that you wrote to the whole disk (`/dev/sdX`), not a partition (`/dev/sdX1`).
- **No network after first boot:** the fresh-install LAN is a DHCP client on
  `eth0`. Check the upstream router's lease table and confirm that the PVE
  bridge reaches that LAN.
- **Recovery:** keep the old disk or a bootable ISO until you can reach
  LuCI/SSH on the new image. Rewriting the combined image replaces the whole
  disk, including the partition table.
- **Upgrade:** use the OpenWrt sysupgrade procedure supported by the running
  image and verify which files its backup rules preserve. Writing a combined
  image directly to the disk replaces its partition table and contents and does
  not preserve the existing configuration. Export a configuration backup and
  confirm a recovery path before upgrading.

File an issue at
https://github.com/hughzadora/openwrt-x86-64-turboacc/issues for build or
runtime problems, and see [OpenWrt
documentation](https://openwrt.org/docs/start) for general OpenWrt help.

## License

Repository-owned material: [GPL-2.0-only](LICENSE). Third-party components:
see their own license notices upstream; this repository does not relicense
them.

## Acknowledgments

- [OpenWrt Project](https://openwrt.org/) — the upstream Linux operating system
  and build system this repository forks; tag `v25.12.7`, branch
  `openwrt-25.12`.
- [LuCI](https://luci.openwrt.org/) — the web interface framework used for
  administration.
- [OpenClash](https://github.com/vernesong/OpenClash) — `luci-app-openclash`,
  installed from the pinned third-party `small_package` feed
  (`feeds.conf.default` pins `kenzok8/small-package.git`; the direct
  OpenClash upstream URL is not verified from this tree).
- TurboACC / shortcut-fe / fullcone NAT — the fullcone NAT, shortcut-fe and
  BBR acceleration integration, including the kernel patches under
  `target/linux/generic/hack-6.12/` and `pending-6.12/`. The tree records
  `fullconenat` from `llccd/netfilter-full-cone-nat` (commit
  `74c5e6f3c7faaf33ece451697537c81781781c20`) and `fullconenat-nft` from
  `fullcone-nat-nftables/nft-fullcone.git`. `luci-app-turboacc` is Lean /
  ImmortalWrt lineage (maintainer Tianling Shen, GPL-3.0-only). A direct
  `chenmozhijin/turboacc` source link is not verified from this repository and
  is therefore not used here.
- Bootstrap — the LuCI theme supplied by the pinned OpenWrt LuCI feed.
- [Tailscale Community
  edition](https://tailscale.com/) — `luci-app-tailscale-community` and
  `tailscale`, installed from the OpenWrt `luci` and `packages` feeds.
- [ttyd](https://github.com/tsl0922/ttyd) — the web terminal shared over LuCI.
- [miniupnpd](https://miniupnp.free.fr/) — UPnP support via
  `miniupnpd-nftables` and `luci-app-upnp`.

No personal machine data, credentials or real network configuration is stored
in this repository. Release assets are generated outputs and are not part of the
source tree.
