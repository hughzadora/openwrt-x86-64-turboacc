# Rill Standard contract

This project consumes the immutable [Rill Standard v0.1.42](https://github.com/hughzadora/rill/releases/tag/v0.1.42) release, source commit `65fde153ab594a5586a5fcf0b0ddbc22eb06b81d`, archive SHA-256 `50d7761db1cc243f2a4d9f8341fdf437a4d1c4b9e286b7088ff4e970caa7a790`. The Bun lockfile pins the released archive. Project commands execute the package's schemas, toolchain checks, commitlint configuration and rebuild gate. Declarations alone do not prove native enforcement; `just check`, hooks and hosted CI provide that evidence.

## Owned contracts and enforcement

| Outcome            | Authority                                                                  | Enforcement and evidence                                                                                |
| ------------------ | -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| Toolchain          | `contracts/standard.json`, `package.json`, `bun.lock`, `toolchain/tool.sh` | `checkCoreToolchain`, `scripts/check-toolchain.mjs`, frozen Bun install and pinned binary wrappers      |
| Commit policy      | `commitlint.config.mjs`, `lefthook.yml`                                    | Native commit-msg hook and hosted PR-range validation, with positive and negative cases                 |
| Documentation      | `README.md`, `README.zh-CN.md`, `INDEX.md`, `docs/`                        | Standard schema, semantic mirror review, About/Acknowledgments checks, formatter and local link checker |
| Rebuild            | `scripts/check-rebuild.mjs`, Issue #1 dispositions                         | `checkRebuildGate` against the verified fallback snapshot and exact candidate Git tree                  |
| Delivery integrity | `docs/reference/versioning.md` and release tooling                         | Full build manifest SHA, hosted CI exact SHA, immutable tag, provenance and checksum read-back          |
| Recovery           | Issue #1 and versioning documentation                                      | Fresh-clone fallback tag verification and a documented recovery branch command                          |
| Delivery metrics   | `contracts/standard.json` and delivery record                              | `DeliveryMetricsSchema`, required/passed/skipped counts and evidence references                         |

## Applicable toolchain

The project uses the Standard common, JavaScript, shell and GitHub Actions profiles. Bun is the runtime, package manager and script runner. The exact pins are declared in `contracts/standard.json`. JavaScript tools are locked in `bun.lock`; binary validators are downloaded only after SHA-256 verification. Python remains a declared common core runtime but no Python profile applies to this source tree.

## Product boundary

The engineering gates establish repository contracts and build evidence. A successful compile or hosted workflow does not prove boot, networking, upgrade, recovery or hardware compatibility. Those require a separate physical acceptance record.

## Delivery metrics

Record start and completion times, elapsed time, accepted features, retries and rework with causes, Owner interventions, and maintenance burden with rationale in the PR. Report required, passed, failed and skipped checks separately. For firmware, attach exact repository and OpenWrt revisions, hosted CI, artifact checksums and any limits on hardware testing. See the [release procedure](versioning.md).
