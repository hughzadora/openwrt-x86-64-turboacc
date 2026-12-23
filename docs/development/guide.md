# Development Guide

This guide covers the repository's build contract and maintenance workflow.

## Build contract

The supported source channel is OpenWrt `openwrt-25.12`, target `x86/64`, generic profile. `patches/VERIFIED_COMMIT` locks release v25.12.7. Official feed revisions come from the release's `feeds.conf.default`; third-party package revisions are pinned in the repository integration. Build outputs and fetched source are generated local state under ignored `build/`.

The repository-native entrypoint is `scripts/build-firmware`:

```sh
# Prepare the pinned source and configuration without compiling.
./scripts/build-firmware --channel stable --prepare-only

# Compile and collect images, checksums, and the manifest.
./scripts/build-firmware --channel stable
```

The preparation stage checks out the locked OpenWrt revision, installs locked official feeds and pinned OpenClash, applies the version-matched TurboACC overlay and MaoFan theme package, and generates the config seed. The full build produces artifacts under `build/out-stable/`. The manifest records the selected upstream revision and repository revision.

## Configuration ownership

`scripts/generate-config-seed.sh` is the authoritative source for non-default x86-64 image selections. Upstream defaults remain owned by OpenWrt. Review the resulting `.config` after `make defconfig`; do not maintain a second package list in documentation.

## Verification

Run the cheap repository gates for documentation and script changes:

```sh
./scripts/repository-check
```

For preparation or configuration changes, run `--prepare-only`. For changes affecting image contents or build behavior, a full build is required for build evidence. Report commands that were unavailable or skipped.

## Release and recovery

`scripts/publish-release --dry-run` validates collected assets, the
`v0.1.0`-based linear version sequence, hosted CI on the exact candidate, and
manifest provenance without publishing. The normal release command publishes
an immutable GitHub Release with `SHA256SUMS.txt` and `provenance.json`. Never
overwrite an existing tag. See [Versioning and release contract](../reference/versioning.md).

A release records build provenance. It does not establish boot, upgrade, hardware compatibility, or recovery acceptance. Validate on the intended hardware before treating the image as accepted.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| Source revision mismatch | Inspect `patches/VERIFIED_COMMIT` and the exact upstream revision in build logs. |
| Feed or source download failure | Check network access and retry only after identifying the failed endpoint or transfer. |
| TurboACC package is missing | Inspect `scripts/install-turboacc.sh` output and verify `package/turboacc/luci-app-turboacc/Makefile` exists in the prepared source. |
| Selected package missing after `make defconfig` | Check package availability after feed installation and the exact symbols in the generated `.config`. |
| Build succeeded but artifact is absent | Inspect `build/upstream-stable/bin/targets/x86/64/` and the artifact collection rules. |

## References

- [Documentation portal](../README.md)
- [README](../../README.md)
- [Contribution workflow](../../CONTRIBUTING.md)
- [Build scripts](../../scripts/README.md)
- [TurboACC integration ownership](../../patches/README.md)
