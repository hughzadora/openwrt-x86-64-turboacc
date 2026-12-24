# Repository index

This index identifies the authoritative owner for each responsibility and the next useful entry point.

## Product and documentation

| Path                                                                     | Responsibility                                                   | Use it to                          |
| ------------------------------------------------------------------------ | ---------------------------------------------------------------- | ---------------------------------- |
| [README.md](README.md) / [README.zh-CN.md](README.zh-CN.md)              | English canonical product contract and Simplified Chinese mirror | Evaluate and build firmware        |
| [docs/README.md](docs/README.md)                                         | Documentation portal                                             | Find focused guidance              |
| [docs/development/guide.md](docs/development/guide.md)                   | Build and contributor toolchain                                  | Prepare changes or diagnose builds |
| [docs/operations/home-router.md](docs/operations/home-router.md)         | Installation and recovery guidance                               | Install or recover a device        |
| [docs/reference/router-state.md](docs/reference/router-state.md)         | Target and hardware evidence boundary                            | Check support limits               |
| [docs/reference/standard.md](docs/reference/standard.md)                 | Pinned Rill Standard contract and native evidence                | Audit project gates                |
| [docs/reference/versioning.md](docs/reference/versioning.md)             | Immutable version sequence and release evidence                  | Prepare a release                  |
| [docs/reference/delivery-metrics.md](docs/reference/delivery-metrics.md) | Delivery metrics record shape                                    | Record integrated work             |

## Build inputs and implementation

| Path                                                               | Responsibility                                              | Use it to                           |
| ------------------------------------------------------------------ | ----------------------------------------------------------- | ----------------------------------- |
| [scripts/build-firmware](scripts/build-firmware)                   | Fetch source, prepare inputs, compile and collect artifacts | Build firmware                      |
| [scripts/generate-config-seed.sh](scripts/generate-config-seed.sh) | Non-default image selections                                | Change package/config choices       |
| [scripts/install-turboacc.sh](scripts/install-turboacc.sh)         | Apply vendored integration overlay                          | Inspect TurboACC integration        |
| [patches/VERIFIED_COMMIT](patches/VERIFIED_COMMIT)                 | Locked OpenWrt revision                                     | Review source pin changes           |
| [patches/README.md](patches/README.md)                             | Vendored input ownership and update policy                  | Maintain upstream inputs            |
| [contracts/standard.json](contracts/standard.json)                 | Machine-validated Standard contract                         | Review toolchain/docs/commit policy |
| [package.json](package.json) / [bun.lock](bun.lock)                | Pinned project tooling and Standard dependency              | Install the developer toolchain     |
| [toolchain/](toolchain/tool.sh)                                    | Checksum-pinned shell/action validators                     | Run pinned native tools             |

## Verification and recovery

| Path                                                                                                                  | Responsibility                                         | Use it to                                         |
| --------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ | ------------------------------------------------- |
| [justfile](justfile)                                                                                                  | Project-native command entry points                    | Run `just check`, `just prepare`, or `just build` |
| [scripts/check-toolchain.mjs](scripts/check-toolchain.mjs) / [scripts/check-standard.mjs](scripts/check-standard.mjs) | Runtime Standard and README mirror contract check      | Verify declared contracts                         |
| [scripts/check-rebuild.mjs](scripts/check-rebuild.mjs)                                                                | Native Git snapshot rebuild gate                       | Verify path dispositions and retired blobs        |
| [scripts/check-links.mjs](scripts/check-links.mjs)                                                                    | Local Markdown links and anchors                       | Diagnose broken navigation                        |
| [scripts/publish-release.mjs](scripts/publish-release.mjs)                                                            | Exact-SHA release validation, provenance and checksums | Publish an accepted release                       |
| [AGENTS.md](AGENTS.md), [CONTRIBUTING.md](CONTRIBUTING.md), [SECURITY.md](SECURITY.md)                                | Engineering, contribution and security boundaries      | Start work or report a vulnerability              |
| [.github/workflows/](.github/workflows/ci.yml)                                                                        | Hosted gates on PR and main push                       | Check exact candidate CI evidence                 |

## Presentation contract

- Canonical README: `README.md`; language mirror: `README.zh-CN.md`.
- About and Acknowledgments sections are maintained in both languages.
- Formatting, link integrity, security and toolchain checks are declared in `contracts/standard.json` and run through `just check`.
- The whole-product rebuild baseline is `13259b0ee9ae2457a3bfb5a3a23c774ba3554024`, protected by the verified fallback tag recorded in Issue #1.
