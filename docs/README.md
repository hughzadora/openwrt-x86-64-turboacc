# Documentation Portal

Canonical product entry point: [README.md](../README.md). This portal owns documentation navigation and the repository presentation contract.

## Authoritative documentation

| Area | File | Owns |
| --- | --- | --- |
| Product, requirements, build, outputs, limitations | [README.md](../README.md) | User-facing supported build contract |
| Development and build troubleshooting | [Development guide](development/guide.md) | Maintainer workflow and build evidence |
| First boot and recovery | [Operations guide](operations/home-router.md) | Generic install, disk-writing, and recovery guidance |
| Hardware and artifact boundaries | [Firmware reference](reference/router-state.md) | Compatibility and evidence limits |
| Delivery evidence | [Metrics and evidence](reference/delivery-metrics.md) | Per-delivery record shape |
| Versioning and releases | [Versioning and release contract](reference/versioning.md) | `v0.1.0` baseline, linear `v0.1.N` sequence, provenance and release checks |
| Rill Standard adoption | [Rill Standard adoption](reference/standard.md) | Installed v0.1.42 contract mapping and scope |
| Repository ownership map | [INDEX.md](../INDEX.md) | Responsibilities and next steps |
| Agent constraints | [AGENTS.md](../AGENTS.md) | Repository-wide agent rules |
| Contribution workflow | [CONTRIBUTING.md](../CONTRIBUTING.md) | Branch, commit, validation, and PR workflow |

## Language contract

English is authoritative for repository documentation and engineering artifacts. No translated mirrors are maintained. Owner-facing communication may use Simplified Chinese.

## Presentation and validation contract

- Canonical README: [README.md](../README.md).
- Repository map: [INDEX.md](../INDEX.md).
- This portal: `docs/README.md`.
- Formatting: `./scripts/check-format`.
- Relative links and anchors: `./scripts/check-links`.
- Combined local gate: `./scripts/repository-check`.
- Commit policy: Conventional Commits with non-empty `Why:` and `How:` sections, enforced by `.githooks/commit-msg` and hosted CI.

## Navigation

- [Project overview and quick start](../README.md)
- [Development guide](development/guide.md)
- [Install and recovery](operations/home-router.md)
- [Firmware reference](reference/router-state.md)
- [Delivery metrics and evidence](reference/delivery-metrics.md)
- [Versioning and release contract](reference/versioning.md)
- [Rill Standard adoption](reference/standard.md)
- [Repository index](../INDEX.md)
