# Build Integration Inputs

Navigation: [Documentation portal](../docs/README.md) · [English README](../README.md) · [简体中文 README](../README.zh-CN.md)

## Responsibility

This directory holds version locks and reviewed inputs for the downstream build integration. `VERIFIED_COMMIT` locks the OpenWrt v25.12.7 release commit. TurboACC's reviewed kernel 6.12 and package inputs are vendored under `turboacc/stable-25.12/files/`; the installer selects firewall4, nftables, and libnftnl patches against the locked upstream package versions without replacing their Makefiles. Only the MaoFan theme package is vendored under `maofan/files/`; OpenClash is selected from its pinned feed revision. Third-party code keeps its own notices and license declarations. See the README acknowledgements for source revisions.

## Edit and maintenance rules

- Advance the OpenWrt lock only to a reviewed stable release after preparation and a full build.
- Keep every official feed revision from that release's `feeds.conf.default`; do not resolve floating feed heads.
- Review vendored TurboACC and MaoFan changes against their upstream projects before updates, and record exact source provenance and license notices.
- Keep third-party copyright and license notices with their source. This repository's license does not relicense third-party code.
- Keep generated upstream source and build output out of this directory and out of version control.
- Update this file when integration inputs, ownership, or their update policy changes.
