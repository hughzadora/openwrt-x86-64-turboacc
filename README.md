# OpenWrt x86-64 TurboACC

A pinned OpenWrt 25.12 stable firmware build for generic x86-64 systems. The image includes OpenClash, TurboACC, MaoFan as the default LuCI theme, Tailscale Community, ttyd, UPnP, nftables Full Cone NAT, and TCP BBR. Upstream source is fetched into ignored local build state.

[GPL-2.0](LICENSE) · [Documentation](INDEX.md) · [Security](SECURITY.md)

## Table of Contents

- [What it builds](#what-it-builds)
- [Requirements](#requirements)
- [Quick start](#quick-start)
- [Build outputs](#build-outputs)
- [Versioning and releases](#versioning-and-releases)
- [Repository map](#repository-map)
- [About](#about)
- [Development](#development)
- [License](#license)
- [Acknowledgments](#acknowledgments)

## What it builds

The supported target is OpenWrt 25.12 stable, x86/64, generic profile. The OpenWrt v25.12.7 release and its official feed commits are pinned. The image selects OpenClash, TurboACC with Full Cone NAT support, the TCP BBR kernel module, MaoFan, Tailscale and its LuCI Community app, ttyd with its LuCI app, and the nftables UPnP daemon with its LuCI app. MaoFan is selected as the default LuCI theme on first boot. UPnP and ttyd are enabled on LAN; ttyd runs `/bin/login`. The Tailscale daemon is enabled without credentials or network enrollment; the owner must authorize the node after boot. OpenClash is installed and awaits a user supplied configuration. UPnP uses the package's secure mode. No management ports are opened on WAN.

TurboACC kernel patches match Linux 6.12, while firewall4, nftables, and libnftnl patches are selected by the versions in the locked OpenWrt source. Official feeds use the revisions recorded in the v25.12.7 source tree. OpenClash and MaoFan theme inputs are pinned separately; only the named packages are integrated from those projects.

This build is for generic x86-64 hardware. Device compatibility, storage layout, NIC support, and firmware update behavior depend on the actual system. Keep a recovery path and verify the target before writing an image to a disk.

## Requirements

- Linux x86-64 with the packages required by the [OpenWrt build system](https://openwrt.org/docs/guide-developer/build-system/install-buildsystem).
- Git, Bash, curl, Python 3.8+, GNU make, a C compiler, and `sha256sum`.
- Network access to `git.openwrt.org`, GitHub, and the configured package feeds.
- Adequate disk space for a full OpenWrt build tree; 80 GB or more is a practical starting point.

## Quick start

```sh
git clone https://github.com/hughzadora/openwrt-x86-64-turboacc.git
cd openwrt-x86-64-turboacc

# Prepare pinned OpenWrt stable source, feeds, integration, and config.
./scripts/build-firmware --channel stable --prepare-only

# Build firmware and collect images, checksums, and provenance.
./scripts/build-firmware --channel stable
```

The first command prepares `build/upstream-stable/`; generated source and build data stay under ignored `build/`. A full build can take hours.

## Build outputs

Collected artifacts are written to `build/out-stable/` with the `stable-` prefix. The output contains upstream produced BIOS and EFI combined images, ISO images, the kernel image, target manifest, `SHA256SUMS.txt`, and `build-manifest.json`. The manifest records the exact OpenWrt commit, repository commit, build time, and artifacts.

Publish an immutable GitHub Release only after reviewing the artifacts and their checksums:

```sh
./scripts/publish-release --dry-run
./scripts/publish-release
```

A successful build proves compilation and artifact collection. It does not prove that an image boots or updates correctly on every x86-64 machine.

## Versioning and releases

Releases follow the linear `v0.1.N` sequence from the immutable `v0.1.0` baseline (`126996f5c75e279eeffa672028295fc928cb573e`): each accepted first-parent commit on `main` produces the next version and one immutable GitHub Release with `SHA256SUMS.txt` and `provenance.json`. The version is derived from the build manifest's `repo_sha`, which must also have a successful hosted `CI` run on `main`. Historical calendar-tagged firmware releases (`v26.12`, `v26.12.2`, `v26.12.3`, plus draft `v26.12.4`) remain unchanged for download compatibility. See [Versioning and release contract](docs/reference/versioning.md) and [Rill Standard adoption](docs/reference/standard.md).

## Repository map

See [INDEX.md](INDEX.md) for ownership, navigation, configuration, validation, and recovery pointers.

## About

This repository is a thin, pinned integration layer over upstream OpenWrt 25.12 stable rather than a fork of OpenWrt source. It owns the build contract, feed and third-party revision locks, configuration seed, validation gates, and release provenance; upstream source and generated build state stay outside tracked files. It is Rill-driven under the installed [Rill Standard v0.1.42](docs/reference/standard.md), with the Owner retaining product intent and physical hardware acceptance.

## Development

Read [CONTRIBUTING.md](CONTRIBUTING.md) before preparing changes. The repository validation entrypoint is:

```sh
./scripts/repository-check
```

Commits use Conventional Commits and include non-empty `Why:` and `How:` body sections. Enable the local hook with `git config core.hooksPath .githooks`.

## License

The repository's build scripts, documentation, and original integration material are licensed under GPL-2.0-only; see [LICENSE](LICENSE). Vendored TurboACC code declares GPL-3.0-only and MaoFan declares Apache-2.0. OpenWrt and other third-party components retain their upstream notices and licenses; this repository does not relicense them.

## Acknowledgments

Thanks to the upstream maintainers and contributors:

- [OpenWrt](https://github.com/openwrt/openwrt), release `v25.12.7` (`9b2171e9c4934faed2e074f9075c26686b55b505`), for the stable build system and official feeds.
- [kenzok8/small-package](https://github.com/kenzok8/small-package), revision `2d75cb64aafb9ccd9ceba424d9aea3021255af83`, for the OpenClash package.
- [mufeng05/turboacc](https://github.com/mufeng05/turboacc), revision `ae412f5dffb2199bdd6c0a02a7bcba31ae0e544e`, for TurboACC packages and kernel/netfilter patches.
- [huladabang/luci-theme-maofan](https://github.com/huladabang/luci-theme-maofan), revision `b462e42bf99ee4f79a8592eab0c0f06af734decb`, for the MaoFan theme.

Third-party notices and component license declarations govern their respective files.
