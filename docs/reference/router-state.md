# Firmware and Hardware Reference

## Supported build target

| Item              | Contract                                                                 |
| ----------------- | ------------------------------------------------------------------------ |
| OpenWrt channel   | `openwrt-25.12`, locked to v25.12.7                                      |
| Target            | `x86/64`                                                                 |
| Profile           | `generic`                                                                |
| Package additions | OpenClash, TurboACC, MaoFan, Tailscale Community, ttyd, UPnP, TCP BBR    |
| Boot artifacts    | Upstream-generated BIOS/EFI combined images and ISO images, when present |

The image contract is generic and does not certify a motherboard, NIC, storage controller, firmware mode or peripheral. Check upstream driver support and preserve a device-specific recovery method before deployment.

## Provenance

`build/out-stable/build-manifest.json` records the OpenWrt source SHA, repository SHA, build timestamp, and collected artifacts. `build/out-stable/SHA256SUMS.txt` records image and manifest digests. Verify both files alongside the image used.

The OpenWrt source lock is held in `patches/VERIFIED_COMMIT`; official feeds are pinned by the v25.12.7 source's `feeds.conf.default`. OpenClash, TurboACC, and MaoFan source revisions are recorded in the README acknowledgements. Tailscale Community, ttyd, and UPnP are supplied by the pinned official feeds.

## Evidence limits

- A repository check validates source-level contracts and documentation links.
- Preparation validates the source setup and generated configuration.
- A full build validates compilation and artifact collection for the recorded revisions.
- Only a real target-system test validates boot, NIC operation, update behavior, and recovery.
