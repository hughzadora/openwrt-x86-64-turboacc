# Versioning and Release Contract

This file is the single authoritative source for release identity, version
numbering, and publication checks in this repository. It implements the
delivery-integrity outcome of the installed Rill Standard v0.1.42: exact
candidate identity, version, provenance, artifacts, release checks, and
recoverable records. The linear sequence follows Rill's first-parent release
model; the repository owns its own checks and artifact names.

## Version scheme and baseline

- The immutable version baseline is `v0.1.0`, tagged on the first repository
  commit `126996f5c75e279eeffa672028295fc928cb573e`.
- Every accepted first-parent commit on `main` after `v0.1.0` is exactly one
  release candidate: `v0.1.N`, where `N` is the first-parent distance from the
  baseline (`v0.1.1`, `v0.1.2`, ...). Documentation and dependency merges count.
- Releases are append-only. A tag is never moved, deleted, or reused for a
  different commit. Every new release increments `N` by one; no `latest` alias,
  pre-release suffix, or parallel channel is used.
- The baseline SHA is the single source of truth in `scripts/publish-release`;
  `git rev-list --first-parent v0.1.0..origin/main` derives the sequence.
- Upstream OpenWrt identity (`v25.12.7`, exact commit, feed pins, TurboACC pin,
  MaoFan pin) belongs in `build-manifest.json` and `provenance.json`, never in
  the repository tag.

### Historical calendar releases

`v26.12`, `v26.12.2`, and `v26.12.3` are immutable calendar-tagged firmware
releases published from `a7edd5f72f5de58cfa8aca888ffd30d5b537e81d` before the
linear `v0.1.N` scheme was adopted. They remain unchanged for download
compatibility and are not part of the `v0.1.N` first-parent sequence. A draft
`v26.12.4` release also exists from the same commit; it is unpublished and
awaits the Owner's decision. New releases use `v0.1.N` only; calendar tags are
not created again.

## Candidate identity

A release candidate is the exact repository commit recorded as `repo_sha` in
`build/out-stable/build-manifest.json`. The tag must target that commit and
match the first-parent sequence derived from `v0.1.0`. The script refuses
publication when:

- the tag format does not match `v0.1.N` with `N >= 1`, already exists locally
  or on GitHub, or does not match the next sequence position for `repo_sha`;
- `repo_sha` is not a full lowercase 40-character commit id present in this
  repository, does not descend from `v0.1.0`, or is not on `origin/main`;
- the collected artifact list, checksums, or manifest provenance are invalid;
- hosted CI has no successful `CI` workflow run on `push` to `main` for that
  exact `repo_sha`.

A successful local build is not proof of hosted CI or physical hardware
acceptance. Firmware compilation is local and is not part of hosted CI.

## Published record

Each release carries the collected firmware artifacts,
`manifest-stable.json`, `SHA256SUMS.txt`, and `provenance.json`. The provenance
asset records the repository, exact commit, tag, channel, upstream commit and
feed pins, third-party pins, and the SHA-256 digest and byte size of every
collected artifact. `SHA256SUMS.txt` covers all staged files including
`provenance.json`. After creation, the publisher reads back the tag target and
the release asset set to confirm the published state.

Existing releases are verified, never rewritten. If an existing release does
not satisfy this contract, publication is blocked until the conflict is
understood; the historical release is not altered.

## Release procedure

```sh
./scripts/build-firmware --channel stable
./scripts/publish-release --dry-run
./scripts/publish-release
```

The version is derived automatically from the first-parent sequence; `--tag`
accepts an explicit `v0.1.N` only when it matches that sequence.

## References

- [Rill Standard adoption](standard.md)
- [Development guide](../development/guide.md)
- [Build and release scripts](../../scripts/README.md)
- [Delivery metrics and evidence](delivery-metrics.md)
