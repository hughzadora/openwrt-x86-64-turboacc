# OpenWrt x86-64 TurboACC

[![CI](https://github.com/hughzadora/openwrt-x86-64-turboacc/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/hughzadora/openwrt-x86-64-turboacc/actions/workflows/ci.yml)
[![Latest release](https://img.shields.io/github/v/release/hughzadora/openwrt-x86-64-turboacc)](https://github.com/hughzadora/openwrt-x86-64-turboacc/releases/latest)
[![OpenWrt 25.12](https://img.shields.io/badge/OpenWrt-25.12-0075A8)](https://openwrt.org/)
[![GPL-2.0-only](https://img.shields.io/badge/license-GPL--2.0--only-555)](LICENSE)

A pinned OpenWrt 25.12 stable firmware for generic x86-64 PCs and appliances, with OpenClash, TurboACC, MaoFan, Tailscale Community, ttyd and UPnP.

[简体中文](README.zh-CN.md) · [License](LICENSE) · [Repository index](INDEX.md) · [Security](SECURITY.md)

## Contents

- [Download and install](#download-and-install)
- [Proxmox VE](#proxmox-ve)
- [First boot](#first-boot)
- [Build firmware](#build-firmware)
- [Outputs](#outputs)
- [Troubleshooting and recovery](#troubleshooting-and-recovery)
- [About](#about)
- [License](#license)
- [Acknowledgments](#acknowledgments)

## Download and install

### 1. Choose the right image

Download files from one entry on the [Releases page](https://github.com/hughzadora/openwrt-x86-64-turboacc/releases); do not mix versions. The supported target is generic x86-64. This does not guarantee support for every PC's network adapters, storage controller, firmware or other hardware.

| Boot mode                               | Whole disk                                                   | Bootable media                                |
| --------------------------------------- | ------------------------------------------------------------ | --------------------------------------------- |
| BIOS or [PVE with SeaBIOS](#proxmox-ve) | `stable-openwrt-x86-64-generic-squashfs-combined.img.gz`     | `stable-openwrt-x86-64-generic-image.iso`     |
| UEFI                                    | `stable-openwrt-x86-64-generic-squashfs-combined-efi.img.gz` | `stable-openwrt-x86-64-generic-image-efi.iso` |

A `combined` image is written to a whole disk. An ISO is bootable media; this repository does not provide a universal installer workflow for every device. Do not write a kernel `.bin`, package `.apk` or manifest file as if it were a complete disk image.

### 2. Verify the download

Keep the release assets together in one directory, including `SHA256SUMS.txt`. Verify all listed files there:

```sh
sha256sum --check SHA256SUMS.txt
```

To verify only the image you plan to use, compare its locally calculated digest with the matching filename in the release's checksum file:

```sh
sha256sum stable-openwrt-x86-64-generic-squashfs-combined.img.gz
```

A matching digest confirms file integrity. It does not confirm hardware compatibility or successful boot.

**Using a VM?** Skip the physical disk steps and follow [Proxmox VE](#proxmox-ve).

### 3. Prepare the target

Before writing anything:

1. Back up files and configuration from the destination disk. Writing a combined image replaces its partition table and contents.
2. Prepare recovery media or keep the old, known-good system disk available.
3. Confirm whether the machine boots in BIOS or UEFI mode.
4. Disconnect other disks if you could confuse them with the destination.

### 4. Write a combined disk image

On Linux, list disks by model and size, then identify the **whole destination disk**. Unmount its partitions first. The example below is destructive: replace `/dev/sdX` only after checking the output of `lsblk`.

```sh
lsblk -o NAME,SIZE,MODEL,TRAN,MOUNTPOINTS
gzip -dc stable-openwrt-x86-64-generic-squashfs-combined.img.gz | sudo dd of=/dev/sdX bs=16M status=progress conv=fsync
```

For UEFI, use the filename ending in `-efi.img.gz`. Use the whole disk such as `/dev/sdX` or `/dev/nvme0n1`, not a partition such as `/dev/sdX1` or `/dev/nvme0n1p1`. Check the destination again before pressing Enter; `dd` does not ask for confirmation.

### 5. Boot an ISO

Write the ISO to a separate USB device using an image-writing utility. Choose that USB device from the firmware boot menu and confirm how OpenWrt's ISO mode behaves on your hardware before writing to an internal disk. Keep the original disk unchanged until the recovery route is known to work. BIOS systems use the non-`efi` ISO; UEFI systems use the `-efi.iso` file.

## Proxmox VE

Use the **BIOS combined** image as a QEMU disk. Keep the PVE management bridge unchanged. Never run the physical disk `dd` command on the host.

```mermaid
flowchart LR
    A[Verify SHA-256] --> B[Unpack RAW] --> C[Import disk] --> D[Boot virtio0]
```

**1.** In **Create VM**, choose no installation media, SeaBIOS, 2 cores and 1024 MiB RAM. Skip the blank disk and leave the VM stopped. Add two VirtIO NICs on separate isolated bridges without physical ports or DHCP servers. A single VirtIO NIC also works: the guest then joins that bridge network as a DHCP client.

**2.** Copy the BIOS `.img.gz` and `SHA256SUMS.txt` from the same release to a new directory on the VM's node. Verify the image there as above. Stop on a mismatch. In the node shell, replace `101` with the new VM ID and `local-lvm` with storage that accepts disk images.

```sh
disk=stable-openwrt-x86-64-generic-squashfs-combined.img
gzip -dk "$disk.gz" && qm disk import 101 "$PWD/$disk" local-lvm
```

**3.** Under **Hardware**, open the newly imported **Unused Disk** and attach it as **VirtIO Block** (`virtio0`). In **Options → Boot Order**, enable it and move it first. If SeaBIOS finds no disk, check these settings and the image variant.

**4.** Start the VM. In **Console**, run `passwd`, then `ip link` and `uci show network`. Match MAC addresses to PVE devices before assigning bridges. Test LuCI from a client VM on the isolated LAN. Check for subnet and DHCP conflicts before connecting the uplink.

Example from a local QEMU boot of v0.1.0 with two VirtIO NICs. LAN used `192.168.1.1/24` and WAN used DHCP. Check your own port order.

```mermaid
flowchart LR
    Client[Test VM] --- LAN[Isolated bridge] ---|eth0 LAN| Router[OpenWrt] ---|eth1 WAN| WAN[Separate bridge]
    WAN -. After checks .-> Gateway[Uplink]
```

Back up the working VM before upgrades. If routing fails, disconnect the new VM and restore the backup with the original bridge assignments. See the [PVE disk import reference](https://pve.proxmox.com/pve-docs/qm.1.html#cli_qm_disk_import).

## First boot

Network mode depends on how many Ethernet ports the machine has. With two or more ports, the first port is the standalone LAN (`192.168.1.1`) and the second is a DHCP WAN; connect one computer directly to a LAN port and browse to `http://192.168.1.1/`. With a single port, the intended side-router (bypass router) use, the device joins the existing network as a DHCP client and its LAN DHCP server stays off; find the assigned address in the upstream router's leases. If that subnet is already used on your network, disconnect the upstream network and check the device console.

The default login name is `root`. The image does not include a project-set root password. OpenWrt may initially allow local or LuCI access without a password; set a strong root password immediately from the console with `passwd` or through LuCI before using LAN services. Never leave the device's management services exposed to WAN.

Do not guess which physical port is LAN or WAN. Port assignment depends on the PC's NIC order and this generic target cannot know a vendor's silk-screen labels. Use the local console, connect one port at a time, and observe link/address behavior. For multiple adapters, label ports after confirming their roles.

Official package feeds default to the USTC mirror (`https://mirrors.ustc.edu.cn/openwrt/`) so `apk` works from mainland China. The third-party `small_package` feed keeps its original URL. Change the host in `/etc/apk/repositories.d/distfeeds.list` to use another mirror.

Included services need your review:

- **LuCI:** Chinese language packages and the MaoFan theme are selected. With two or more ports the standalone LAN is `192.168.1.1`; with one port use the address assigned by the upstream network.
- **OpenClash:** Installed without a subscription, proxy profile or user configuration. Add and inspect your own configuration before enabling it.
- **Tailscale:** The daemon is enabled, but the node is not enrolled. Authorize it with your own tailnet after boot.
- **ttyd:** The first-boot configuration attempts to enable it on LAN and uses `/bin/login`. Set the root password first.
- **UPnP:** Configured in secure mode for the LAN-facing network. Review whether your network should allow it.
- **TurboACC:** Selected integration includes Full Cone NAT support. Confirm package and kernel-module state on the running device before relying on a feature.

## Build firmware

This section is for people compiling firmware. Ordinary users can install a release without Bun, uv or Just.

### Host requirements

Use Linux x86-64 with a case-sensitive filesystem, working symlinks, Git, network access to `git.openwrt.org` and GitHub, and about 80 GB of free space as a practical starting point. A full build can take hours. Install the current host dependencies from the [OpenWrt build system guide](https://openwrt.org/docs/guide-developer/toolchain/install-buildsystem).

For Debian or Ubuntu, the common package names are:

```sh
sudo apt update
sudo apt install build-essential clang flex bison g++ gawk gcc-multilib g++-multilib gettext git libncurses-dev libssl-dev python3 python3-setuptools rsync swig unzip zlib1g-dev file wget curl
```

Use the tool versions in [`contracts/standard.json`](contracts/standard.json). Install Bun and uv using their official instructions. uv runs the pinned Just version below.

### Compile

```sh
git clone https://github.com/hughzadora/openwrt-x86-64-turboacc.git
cd openwrt-x86-64-turboacc
bun install --frozen-lockfile
uv tool run --from rust-just==1.60.0 just check
./scripts/build-firmware --channel stable --prepare-only
./scripts/build-firmware --channel stable
```

The preparation command downloads the locked OpenWrt 25.12.7 source, prepares feeds and integration packages, writes the configuration seed and runs `make defconfig`; it does not compile firmware. The full command builds the selected packages and images. The default job count follows the host CPU count. If memory is tight, reduce parallelism with `./scripts/build-firmware --channel stable --jobs 4` (use an integer appropriate for your host).

The maintained package and target configuration is in [`scripts/generate-config-seed.sh`](scripts/generate-config-seed.sh). Do not treat generated `build/upstream-stable/.config` as the source of truth. Source locks and package provenance are described in [`patches/README.md`](patches/README.md).

## Outputs

The build collects artifacts in the ignored directory `build/out-stable/`:

- `stable-*-combined*.img.gz` — complete compressed disk images.
- `stable-*-image*.iso` — BIOS or UEFI ISO images.
- `stable-*-generic.manifest` — packages selected in the image.
- `stable-*-kernel.bin` — kernel only, not a complete disk image.
- `stable-luci-app-turboacc-*.apk` — separately collected TurboACC package.
- `build-manifest.json` — repository, OpenWrt, feed and integration revisions plus artifact names.
- `SHA256SUMS.txt` — checksums for collected artifacts and the build manifest.
- `build.log` — full build output after successful artifact collection.

The active build log is `build/out-stable-build.log`; after successful collection it is moved to `build/out-stable/build.log`. Confirm `build-manifest.json` has the `repo_sha` you intended, then run `sha256sum --check SHA256SUMS.txt` in `build/out-stable/`.

## Troubleshooting and recovery

- **No LuCI page:** Connect a single client directly to a LAN port, set the client's address to the same subnet if needed, and try `http://192.168.1.1/`. Check link lights and the local console. If the PC has several NICs, identify ports one at a time.
- **No root login:** There is no project-provided password. Set one at the local console. If a password is already set and lost, use the matching OpenWrt failsafe or password-reset procedure from the device console.
- **Build host dependency error:** Install the missing package from the current OpenWrt host guide, then rerun preparation.
- **Source or feed download error:** Check DNS, proxy and outbound access to `git.openwrt.org` and GitHub. The build uses pinned revisions; it should not be “fixed” by switching to a floating branch.
- **TurboACC package missing:** Read the earliest failure in the build log and inspect the matching inputs under `patches/turboacc/`. Do not copy files from a different revision.
- **Required config symbol missing:** Check package-feed installation, `scripts/generate-config-seed.sh` and the first Kconfig error.
- **Build killed or out of memory:** Reduce `--jobs`, ensure swap and free disk are available, and retry with the same pinned source.
- **New image does not boot:** Confirm the BIOS/UEFI variant, verify its checksum, inspect the console, and restore the old disk or recovery media prepared before installation.

Back up configuration and application data before upgrading. OpenWrt x86 upgrade behavior depends on the currently installed layout and source version; follow the matching upstream x86 instructions for the actual machine. Do not assume an image write or sysupgrade preserves settings. Keep the old image, its checksum and a tested recovery path until the new system is verified.

Build and hosted CI results do not establish physical boot, network, upgrade or rollback compatibility. Test these on the intended device.

## About

The `x86/64` generic build includes TCP BBR. See the [OpenWrt revision](patches/VERIFIED_COMMIT), [integration sources](patches/README.md) and [release provenance](docs/reference/versioning.md).

## License

This project inherits OpenWrt's GPL-2.0-only license for repository-owned material; see [LICENSE](LICENSE). Vendored TurboACC, MaoFan and other third-party components keep their own upstream license notices. The root license does not change their terms.

## Acknowledgments

- [OpenWrt](https://github.com/openwrt/openwrt) for the stable build system and official feeds.
- [kenzok8/small-package](https://github.com/kenzok8/small-package) for the integrated OpenClash package.
- [mufeng05/turboacc](https://github.com/mufeng05/turboacc) for TurboACC packages and kernel/netfilter patches.
- [huladabang/luci-theme-maofan](https://github.com/huladabang/luci-theme-maofan) for the MaoFan theme.

Exact source revisions and required notices are maintained with the pinned inputs and under `patches/`.
