# Build and release entry points

Navigation: [Documentation portal](../docs/README.md) · [English README](../README.md) · [简体中文 README](../README.zh-CN.md)

| Path                                         | Responsibility                                                                                                                                 |
| -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `build-firmware`                             | Fetch locked OpenWrt inputs, prepare feeds and integration, compile and collect verified artifacts. `--prepare-only` stops before compilation. |
| `generate-config-seed.sh`                    | Sole authority for non-default x86-64 generic selections.                                                                                      |
| `install-turboacc.sh`                        | Apply the reviewed kernel/package-version-matched TurboACC overlay.                                                                            |
| `check-toolchain.mjs`                        | Check the actual pinned runtime and installed JavaScript tool versions.                                                                        |
| `check-standard.mjs`                         | Consume Rill schemas and validate toolchain and README contract declarations.                                                                  |
| `check-rebuild.mjs`                          | Compare native Git baseline/candidate snapshots with the approved whole-product disposition.                                                   |
| `check-links.mjs`                            | Validate local Markdown links and anchors.                                                                                                     |
| `check-commit.mjs`, `check-commit-range.mjs` | Enforce Standard commitlint policy locally and in hosted CI.                                                                                   |
| `publish-release.mjs`                        | Validate exact commit, hosted CI, immutable sequence, provenance and checksum assets.                                                          |

Use `just check`, `just prepare` and `just build` as the supported task entry points. Lefthook provides the local commit-msg hook. Generated source and firmware output stay under ignored `build/`; publication remains separate from compilation.
