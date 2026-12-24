# Agent instructions

See the [repository index](INDEX.md) for build inputs, checks and release guidance.

## Product boundary

This repository owns a pinned OpenWrt 25.12 stable build for generic x86-64 with selected OpenClash, TurboACC, MaoFan, Tailscale Community, ttyd and UPnP integration. Upstream source and generated build trees are not repository content.

## Working rules

- Preserve the single supported stable channel, target and product package contract unless the Owner changes it.
- Keep one authoritative source for each setting; update English and Simplified Chinese README mirrors when public behavior changes.
- Keep generated output under ignored `build/`. Never commit firmware artifacts, private keys, credentials, personal machine data or real network configuration.
- Review provenance and exact revisions before changing external inputs or execution behavior.
- Preserve upstream and inherited OpenWrt license notices. The repository's GPL-2.0-only license applies to repository-owned material and does not relicense third-party components.
- Do not claim reproducibility beyond manifest-pinned revisions or hardware compatibility from compilation.

## Validation

Use the pinned toolchain and project-native commands:

```sh
just check
just prepare
just build
```

Build-contract changes require preparation evidence; build-affecting changes require a complete firmware build. Run `gh act` before release as directed in the development guide, and keep local simulation evidence separate from hosted CI. Commits require Conventional Commits and nonempty `Why:` and `How:` sections. Use a branch and PR; never develop directly on `main`.
