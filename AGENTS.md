# Agent Instructions

## Product and scope

This repository defines a reproducible OpenWrt mainline build for generic x86-64 systems with TurboACC-related packages selected. It owns the build entrypoint, configuration seed, integration inputs, documentation, validation, and release preparation. Upstream OpenWrt source and generated build trees are not repository content.

## Working rules

- Inspect the affected scripts, configuration seed, documentation, and current upstream evidence before changing build behavior.
- Preserve the single supported OpenWrt `main` channel and x86/64 generic profile unless the Owner changes the product contract.
- Keep one authoritative source for each build setting. Update the README and documentation portal when a user-visible contract changes.
- Keep build output under ignored `build/`; never add firmware images, package outputs, private keys, credentials, personal machine data, or real network configuration to the repository.
- Treat downloaded source and scripts as external inputs. Review source provenance and exact revision behavior before changing how they are fetched or executed.
- Do not claim a build is reproducible beyond the exact revisions recorded in its manifest. A successful compile does not prove hardware compatibility or physical acceptance.
- Preserve OpenWrt and third-party license notices. The repository license does not relicense upstream source or third-party components.
- Prefer upstream behavior and the smallest repository-owned delta. Record a removal condition for downstream patches.

## Validation

Run the project-native gate after repository changes:

```sh
./scripts/repository-check
```

For build-contract changes, run the preparation path when its external inputs are authorized and available:

```sh
./scripts/build-firmware --channel main --prepare-only
```

A full firmware build is required to establish build evidence for build-affecting changes. A release still does not establish physical hardware acceptance.

Commits follow Conventional Commits with non-empty `Why:` and `How:` body sections. Enable the native hook with:

```sh
git config core.hooksPath .githooks
```
