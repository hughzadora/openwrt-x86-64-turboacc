# Versioning and release contract

This document is the authoritative source for release identity, numbering, publication checks and recovery. The consumer uses pinned Rill Standard v0.1.42 outcomes and owns the native implementation.

## Version sequence

The new release series starts at `v0.1.0`, created on the merged commit that completes the Rill Standard rebuild. The first-parent commit distance from that exact baseline determines subsequent releases: the baseline is `v0.1.0`, its next first-parent commit is `v0.1.1`, then `v0.1.2`, and so on. Releases are immutable and append-only. Calendar tags and pre-release suffixes are not part of the release series.

The publisher reads the baseline tag from the remote after the first release exists. For the initial release, it accepts only the current `origin/main` commit and only when no remote `v0.1.0` exists. Old local tags are stale and must never be pushed or used as a baseline. A tag or release conflict blocks publication; the publisher does not move or delete an existing tag.

OpenWrt source, feed, TurboACC and MaoFan identities are recorded in the build manifest and provenance. They do not determine repository version numbering.

## Candidate and evidence

The release candidate is the full commit recorded as `repo_sha` in `build/out-stable/build-manifest.json`. Publication requires that commit to be an ancestor of `origin/main`, a successful hosted `CI` run for that exact main commit, valid collected artifacts and checksums, and an unused derived tag. Local build or `gh act` simulation is not hosted CI evidence. Neither proves physical hardware acceptance.

Before publication, create `build/release-evidence.json` from the exact candidate's real checks. Its top-level fields are `manifestSha256` (SHA-256 of the exact `build-manifest.json` bytes) and `report` (the Standard evidence object). `report.candidate` must equal the manifest `repo_sha`; its contract toolchain, commit policy and documentation sections must exactly match `contracts/standard.json`. `report.outcomes` must contain exactly the publisher's required outcome keys, including accessibility/usability and whole-product rebuild. Each outcome must be `PASS`, cite existing repository-relative evidence, and have matching quality check metrics (`19` required, `19` passed, `0` failed, `0` skipped). Evidence references are bound to the candidate: files present in the candidate Git tree must match that tree's blob exactly, while generated files must contain the candidate SHA; the checksum record is bound through the build manifest digest. `hosted-ci` must cite the successful exact-SHA Actions run URL. The publisher rejects stale hashes, unsafe paths, missing evidence and pending outcomes. Do not copy a previous candidate's evidence record or mark an unperformed check as passed.

The exact evidence record is intentionally generated after the merged candidate's complete repository gate and firmware build. It is not committed because it includes the final commit and generated manifest digest. Keep it under ignored `build/` and retain it with the release review materials.

Each release carries the firmware artifacts, manifest, `provenance.json` and `SHA256SUMS.txt`. Provenance records the repository, commit, tag, channel, upstream identities, and each artifact's SHA-256 and byte size. The publisher verifies staged checksums and reads back the published tag target.

## Procedure

```sh
just build
just release-dry-run
# After hosted CI and artifact review:
bun run scripts/publish-release.mjs
```

## Recovery

The pre-rebuild state is preserved at annotated tag `fallback/whole-product-2026-12-24`, targeting `13259b0ee9ae2457a3bfb5a3a23c774ba3554024`. Restore a separate branch with:

```sh
git switch -c recovery/whole-product fallback/whole-product-2026-12-24
```

Never reset or rewrite `main` to recover. After landing, corrective work uses a normal PR from current `main`.

## References

- [Rill Standard contract](standard.md)
- [Development guide](../development/guide.md)
- [Build inputs](../../patches/README.md)
- [Delivery metrics](standard.md#delivery-metrics)
