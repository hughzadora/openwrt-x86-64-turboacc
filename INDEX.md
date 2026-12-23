# Repository Index

This map points to the owner of each responsibility and the right next step.

## Product and documentation

| Path | Responsibility | When to use |
| --- | --- | --- |
| [README.md](README.md) | Product overview, supported build, requirements, outputs, and limitations | Evaluate or build firmware |
| [docs/README.md](docs/README.md) | Documentation navigation and presentation contract | Find authoritative guidance |
| [docs/development/guide.md](docs/development/guide.md) | Build process, troubleshooting, and maintenance workflow | Develop or diagnose a build |
| [docs/operations/home-router.md](docs/operations/home-router.md) | Generic install, first boot, and recovery guidance | Install or recover firmware |
| [docs/reference/router-state.md](docs/reference/router-state.md) | Target, hardware, and evidence boundaries | Check supported target limits |
| [docs/reference/delivery-metrics.md](docs/reference/delivery-metrics.md) | Delivery evidence record shape | Record a substantive delivery |
| [docs/reference/versioning.md](docs/reference/versioning.md) | `v0.1.0` baseline, linear version sequence, and release checks | Version or publish a release |
| [docs/reference/standard.md](docs/reference/standard.md) | Installed Rill Standard v0.1.42 adoption and contract mapping | Audit Rill-driven engineering contracts |

## Build and integration

| Path | Responsibility | When to use |
| --- | --- | --- |
| [scripts/build-firmware](scripts/build-firmware) | Resolve source, prepare feeds and integration, seed configuration, build, and collect artifacts | Build firmware |
| [scripts/install-turboacc.sh](scripts/install-turboacc.sh) | Install the vendored overlay into an OpenWrt source tree under ignored `build/` | Inspect or validate TurboACC integration |
| [scripts/generate-config-seed.sh](scripts/generate-config-seed.sh) | Authoritative non-default x86-64 generic target and package selections | Change image contents |
| [scripts/publish-release](scripts/publish-release) | Check artifact provenance and publish an immutable release | Publish reviewed build output |
| [patches/VERIFIED_COMMIT](patches/VERIFIED_COMMIT) | OpenWrt v25.12.7 source revision lock | Review or advance the pinned stable source |
| [patches/README.md](patches/README.md) | Integration input ownership and update policy | Maintain build inputs |

## Agent, contribution, and security

| Path | Responsibility | When to use |
| --- | --- | --- |
| [AGENTS.md](AGENTS.md) | Repository-wide agent constraints and validation contract | Start agent work |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Branch, commit, validation, and pull request workflow | Prepare a contribution |
| [SECURITY.md](SECURITY.md) | Vulnerability reporting boundaries | Report a vulnerability |

## Verification and release

| Path | Responsibility | When to use |
| --- | --- | --- |
| [scripts/repository-check](scripts/repository-check) | Required files, syntax, executable bits, pinned Actions, formatting, and links | Run local gates |
| [scripts/check-format](scripts/check-format) | Tracked text format | Diagnose formatting failures |
| [scripts/check-links](scripts/check-links) | Relative Markdown link and anchor validation | Diagnose navigation failures |
| [scripts/commit-msg-check](scripts/commit-msg-check) | One Conventional Commit with Why/How | Check a commit message |
| [scripts/commit-policy-check](scripts/commit-policy-check) | Commit policy over a revision range | Validate candidate history |
| [.github/workflows/](.github/workflows/ci.yml) | Hosted repository and pull request gates | Inspect CI evidence |

## Presentation contract

- Canonical entry point: [README.md](README.md).
- Repository map: this file, [INDEX.md](INDEX.md).
- Documentation portal: [docs/README.md](docs/README.md).
- Authoritative language: English; no translated mirrors are maintained.
- Formatting check: `./scripts/check-format`.
- Relative link check: `./scripts/check-links`.
- Combined local gate: `./scripts/repository-check`.
- Commit policy: Conventional Commits with non-empty `Why:` and `How:` sections, enforced by the Git hook and hosted CI.
