# Rill Standard Adoption

This repository is Rill-driven. The installed authority is the immutable
[Rill Standard v0.1.42](https://github.com/hughzadora/rill/releases/tag/v0.1.42)
release (`65fde153ab594a5586a5fcf0b0ddbc22eb06b81d`). Rill defines engineering
outcomes and contracts; this repository owns its configuration, commands,
checks, and lifecycle. Rill's own Bun/Just-based maintainer toolchain and
`0.1.N` product release sequence are not copied into this consumer.

## Contract mapping

| Outcome / contract | Consumer authority | Native enforcement |
| --- | --- | --- |
| Product documentation | [README.md](../../README.md), [INDEX.md](../../INDEX.md), [docs/README.md](../README.md) | `./scripts/check-format`, `./scripts/check-links`, `./scripts/repository-check`, hosted CI |
| About and Acknowledgments | Separate nonempty `## About` and `## Acknowledgments` sections in [README.md](../../README.md) | `./scripts/repository-check` |
| Commit policy | Conventional Commits with non-empty `Why:` and `How:` body sections | `.githooks/commit-msg`, `./scripts/commit-policy-check`, `.github/workflows/ci.yml` |
| Versioning and release | [Versioning and release contract](versioning.md) | `./scripts/publish-release`, hosted CI check on exact candidate SHA |
| Delivery evidence | [Delivery metrics and evidence](delivery-metrics.md) | Build manifest, `SHA256SUMS.txt`, `provenance.json`, release notes |
| Build integrity | [Build contract](../development/guide.md), [patches/VERIFIED_COMMIT](../../patches/VERIFIED_COMMIT) | `./scripts/build-firmware --channel stable`, hosted CI entrypoint checks |

## Core toolchain scope

Rill Standard v0.1.42 inherits a common core toolchain with exact pins
(Bun 1.5.0, Just 1.60.0, uv 0.14.0, Python 3.15.3, Lefthook 2.3.3,
`@commitlint/cli` 21.3.0, oxfmt 0.84.0, editorconfig-checker 4.1.0,
gitleaks 8.30.1, semgrep 1.190.0, rumdl 0.4.3, typos 1.53.0) and applicable
profiles. This repository currently enforces its native POSIX shell, Python 3,
Git hook, and hosted CI checks without those additional tools. Inheriting the
Rill core toolchain and its `checkCoreToolchain` declaration remains an
explicit follow-up; this adoption does not claim full core-toolchain coverage.

## Physical acceptance boundary

A compiled and published image proves build and release integrity only. Boot,
networking, upgrade, and recovery acceptance are recorded separately after
testing on target hardware; see [install and recovery guidance](../operations/home-router.md).
