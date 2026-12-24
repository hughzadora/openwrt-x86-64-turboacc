# Contributing

## Scope

Preserve the supported OpenWrt 25.12 stable x86/64 generic build and package contract. For build-affecting changes, explain the user-visible result, pinned source assumptions and recovery implications. Update both README languages and focused authoritative documentation when public behavior changes.

## Local workflow

1. Create a task branch from `main` and keep the change focused.
2. Read the relevant scripts, configuration authority and pinned upstream behavior.
3. Install locked tools with `bun install --frozen-lockfile` and `bun run lefthook install`.
4. Run `just check`. Build-contract changes also run `just prepare`; build-affecting changes require `just build`.
5. Open a PR with `## Summary`, `## Validation` and a reference to the owning Issue.
6. Before release, run `gh act` and record its local simulation separately from exact-SHA hosted CI evidence.

## Commit messages

Use Conventional Commits with nonempty `Why:` and `How:` body sections:

```text
feat(build): select TurboACC packages for x86-64

Why: The supported image needs the TurboACC application and kernel dependencies.
How: Update the authoritative configuration seed and verify the prepared configuration.
```

Lefthook installs the native hook. Hosted CI checks authored commits in the PR range; merge commits are exempt.

## Pull requests

- Describe user-visible scope under `## Summary`.
- List exact commands and outcomes under `## Validation`, including unavailable checks.
- Include build manifest and checksum evidence for build-affecting changes.
- Keep generated firmware, credentials, private network data and unrelated source out of the PR.
- Do not describe compilation as proof of hardware boot, upgrade or recovery acceptance.
