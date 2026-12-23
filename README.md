# OpenWrt x86-64 TurboACC

A reproducible OpenWrt mainline firmware build for generic x86-64 systems, with TurboACC, nftables Full Cone NAT, and TCP BBR selected. This repository contains the build contract and a vendored TurboACC integration overlay; `scripts/build-firmware` fetches the pinned OpenWrt source into ignored local build state.

[GPL-2.0](LICENSE) · [Documentation](INDEX.md) · [Security](SECURITY.md)

## Table of Contents

- [What it builds](#what-it-builds)
- [Requirements](#requirements)
- [Quick start](#quick-start)
- [Build outputs](#build-outputs)
- [Repository map](#repository-map)
- [Development](#development)
- [License](#license)

## What it builds

The supported target is OpenWrt `main`, x86/64, generic profile. The configuration includes LuCI with Simplified and Traditional Chinese translations, the TurboACC LuCI application, nftables Full Cone NAT, and TCP BBR. Both BIOS and EFI combined disk images and ISO images are collected when produced by upstream.

TurboACC packages and their kernel, firewall, nftables, iptables, and libnftnl patches are vendored under `patches/turboacc/files/` and installed by `scripts/install-turboacc.sh`. The build does not download or run the TurboACC setup script. The OpenWrt source is pinned by `patches/VERIFIED_COMMIT`; feed revisions are resolved by the OpenWrt feed tooling during preparation.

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

# Resolve and prepare the pinned OpenWrt source, update feeds, install TurboACC,
# and validate the config without compiling.
./scripts/build-firmware --channel main --prepare-only

# Build firmware and collect images, checksums, and a provenance manifest.
./scripts/build-firmware --channel main
```

The first command prepares `build/upstream-main/`; generated source and build data stay under ignored `build/`. A successful preparation reports the upstream and repository commit IDs. A full build can take hours.

## Build outputs

Collected artifacts are written to `build/out-main/`. Filenames are prefixed with `main-`. The output contains BIOS and EFI combined images, ISO images, the kernel image, the target manifest, `SHA256SUMS.txt`, and `build-manifest.json`. The manifest records the exact OpenWrt commit, repository commit, build time, and artifacts.

Publish an immutable GitHub Release only after reviewing the artifacts and their checksums:

```sh
./scripts/publish-release --dry-run
./scripts/publish-release
```

A successful build proves compilation and artifact collection. It does not prove that an image boots or updates correctly on every x86-64 machine.

## Repository map

See [INDEX.md](INDEX.md) for ownership, navigation, configuration, validation, and recovery pointers.

## Development

Read [CONTRIBUTING.md](CONTRIBUTING.md) before preparing changes. The repository validation entrypoint is:

```sh
./scripts/repository-check
```

Commits use Conventional Commits and include non-empty `Why:` and `How:` body sections. Enable the local hook with `git config core.hooksPath .githooks`.

## License

The repository's build scripts, documentation, and original integration material are licensed under GPL-2.0-only; see [LICENSE](LICENSE). OpenWrt source and third-party TurboACC material remain subject to their respective upstream notices and licenses. No change in this repository relicenses those upstream works.

## Acknowledgements

Thanks to the OpenWrt community and to the TurboACC project maintainers and contributors, including [mufeng05/turboacc](https://github.com/mufeng05/turboacc), for the upstream TurboACC work this integration builds upon. Third-party notices and component license declarations remain authoritative for their respective files.
