# Development guide

## Prerequisites

Use Linux x86-64 with the packages required by OpenWrt's build system, Git, Bun 1.5.0, `just` 1.60.0, uv 0.14.0 and Python 3.15.3. Network access is required to fetch pinned OpenWrt and feed sources and checksum-pinned validation tools. The full source/build tree is large; reserve about 80 GB of free disk space.

Install the locked JavaScript dependencies and Git hook:

```sh
bun install --frozen-lockfile
bun run lefthook install
```

## Commands

```sh
just check
just prepare
just build
just format
just release-dry-run
```

Build data stays under ignored `build/`. The preparation route uses the single supported OpenWrt 25.12 stable x86/64 generic contract and refuses unsupported channels or a changed upstream lock.

## Change workflow

1. Read `AGENTS.md`, `CONTRIBUTING.md`, `INDEX.md` and the relevant authoritative contract.
2. Keep each setting in one source of truth. Update both README language versions when user-facing behavior changes.
3. Run `just check`; for build-contract changes, also run `just prepare`. Build-affecting changes require a complete firmware build for build evidence.
4. Before release, run the exact workflow locally with `gh act` as requested for this project. Record it as local simulation, separate from successful hosted CI on the exact main commit.
5. Record the exact commit, checks, metrics, limitations and recovery in the Issue/PR record.

Commits use Conventional Commits with nonempty `Why:` and `How:` body sections. Lefthook invokes the Standard-pinned commitlint configuration; CI validates non-merge commits in the PR range.

## Configuration ownership

`scripts/generate-config-seed.sh` is the authoritative source for non-default x86-64 image selections. Upstream defaults remain owned by OpenWrt. Review the resulting `.config` after `make defconfig`; do not maintain a second package list in documentation.

## Release and recovery

`scripts/publish-release.mjs --dry-run` validates collected assets, the new `v0.1.0` baseline sequence, hosted CI on the exact candidate and manifest provenance without publishing. The normal command creates an immutable GitHub Release with checksums and provenance. Never overwrite an existing tag. See [Versioning and release contract](../reference/versioning.md).

A release records build provenance. It does not establish boot, upgrade, hardware compatibility or recovery acceptance. Validate on intended hardware before treating the image as accepted.

## Troubleshooting

| Symptom                                         | Check                                                                                                    |
| ----------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| Source revision mismatch                        | Inspect `patches/VERIFIED_COMMIT` and the exact upstream revision in build logs.                         |
| Feed or source download failure                 | Check network access and identify the failing endpoint before retrying.                                  |
| TurboACC package is missing                     | Inspect `scripts/install-turboacc.sh` output and confirm the package Makefile exists in prepared source. |
| Selected package missing after `make defconfig` | Check package availability after feed installation and symbols in generated `.config`.                   |
| Build succeeded but artifact is absent          | Inspect the x86/64 target output and artifact collection rules.                                          |

## References

- [Documentation portal](../README.md)
- [English README](../../README.md) · [简体中文 README](../../README.zh-CN.md)
- [Contribution workflow](../../CONTRIBUTING.md)
- [Build inputs](../../patches/README.md)
