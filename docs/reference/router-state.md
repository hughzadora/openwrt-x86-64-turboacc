# Firmware and Hardware Reference

## Supported build target

| Item | Contract |
| --- | --- |
| OpenWrt channel | `main` snapshot |
| Target | `x86/64` |
| Profile | `generic` |
| Package additions | TurboACC LuCI application, nftables Full Cone NAT, TCP BBR |
| Boot artifacts | Upstream-generated BIOS/EFI combined images and ISO images, when present |

The target contract does not guarantee support for a particular motherboard, NIC, storage controller, boot firmware, or peripheral. Confirm upstream driver support for the hardware before deployment.

## Provenance

`build/out-main/build-manifest.json` records the OpenWrt source SHA, repository SHA, build timestamp, and collected artifacts. `build/out-main/SHA256SUMS.txt` records artifact digests. Verify both files alongside the image used.

The OpenWrt source lock is held in `patches/VERIFIED_COMMIT`. TurboACC package sources and integration patches are vendored under `patches/turboacc/files/` and installed locally. Feed revisions are selected by OpenWrt feed tooling during preparation; the build manifest records the OpenWrt revision but does not currently lock every feed revision.

## Evidence limits

- A repository check validates source-level contracts and documentation links.
- Preparation validates the source setup and generated configuration.
- A full build validates compilation and artifact collection for the recorded revisions.
- Only a real target-system test validates boot, NIC operation, update behavior, and recovery.
