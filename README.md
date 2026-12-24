# OpenWrt x86-64 TurboACC

A pinned OpenWrt 25.12 stable firmware build for generic x86-64 systems, integrating OpenClash, TurboACC, MaoFan, Tailscale Community, ttyd and UPnP. This repository owns the build contract and reviewed integration inputs; upstream source and generated build trees stay outside version control.

[简体中文](README.zh-CN.md) · [GPL-2.0](LICENSE) · [Repository index](INDEX.md) · [Security](SECURITY.md)

## Table of contents

- [What it builds](#what-it-builds)
- [Requirements](#requirements)
- [Quick start](#quick-start)
- [Outputs and release](#outputs-and-release)
- [Development](#development)
- [About](#about)
- [License](#license)
- [Acknowledgments](#acknowledgments)

## What it builds

The supported target is OpenWrt 25.12 stable, x86/64, generic profile. The selected image includes OpenClash, TurboACC with Full Cone NAT support, the TCP BBR kernel module, MaoFan as the default LuCI theme, Tailscale and its LuCI Community app, ttyd and its LuCI app, plus the nftables UPnP daemon and LuCI app. ttyd and UPnP are configured for LAN use. Tailscale is not enrolled; authorize the node after boot. OpenClash requires a user supplied configuration. No management ports are opened on WAN.

The OpenWrt source and official feeds are pinned by the build contract. OpenClash and MaoFan inputs are separately pinned. TurboACC integration is carried under `patches/`. Hardware compatibility, storage layout, NIC support and update behavior depend on the target system. Keep a recovery path before writing an image.

## Requirements

- Linux x86-64 and the packages required by the [OpenWrt build system](https://openwrt.org/docs/guide-developer/build-system/install-buildsystem).
- Git, Bash, curl, Python, GNU make, a C compiler and `sha256sum`.
- Network access to `git.openwrt.org`, GitHub and configured package feeds.
- About 80 GB of free disk space is a practical starting point for a full build.

## Quick start

```sh
git clone https://github.com/hughzadora/openwrt-x86-64-turboacc.git
cd openwrt-x86-64-turboacc
./scripts/build-firmware --channel stable --prepare-only
./scripts/build-firmware --channel stable
```

The preparation command fetches pinned source and prepares feeds, integration and configuration under ignored `build/`. A full firmware build can take hours.

## Outputs and release

Collected images, manifest, checksums and provenance inputs are written under `build/out-stable/`. Verify `SHA256SUMS.txt` before using any artifact. A successful build proves compilation and artifact collection; it does not prove that an image boots or updates correctly on every machine.

The project uses an immutable linear `v0.1.N` release sequence. The rebuilt main commit establishes `v0.1.0`; later first-parent commits increment the final component. See [versioning](docs/reference/versioning.md) for exact release evidence and recovery rules.

## Development

Read [CONTRIBUTING.md](CONTRIBUTING.md), then use the pinned Bun toolchain and `just` commands listed in [the development guide](docs/development/guide.md). `INDEX.md` maps repository ownership and authoritative configuration.

## About

This repository is a thin integration layer over OpenWrt stable rather than a fork of OpenWrt source. It owns the build contract, source revision locks, configuration seed, validation and release provenance. Rill Standard v0.1.42 is consumed as a pinned release dependency; the project retains its own product intent and release evidence.

## License

Repository-owned build scripts, documentation and original integration material are licensed under GPL-2.0-only; see [LICENSE](LICENSE). Vendored TurboACC and MaoFan materials retain their declared upstream licenses. OpenWrt and other third-party components retain their own notices and licenses.

## Acknowledgments

- [OpenWrt](https://github.com/openwrt/openwrt) for the stable build system and official feeds.
- [kenzok8/small-package](https://github.com/kenzok8/small-package) for the integrated OpenClash package.
- [mufeng05/turboacc](https://github.com/mufeng05/turboacc) for TurboACC packages and kernel/netfilter patches.
- [huladabang/luci-theme-maofan](https://github.com/huladabang/luci-theme-maofan) for the MaoFan theme.

Exact revisions and required notices are maintained with the pinned build inputs and under `patches/`.
