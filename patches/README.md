# Build Integration Inputs

Navigation: [Documentation portal](../docs/README.md) · [README](../README.md)

## Responsibility

This directory holds version locks and reviewed inputs for the downstream build integration. The OpenWrt source revision is recorded in `VERIFIED_COMMIT`. TurboACC packages and integration patches are vendored under `turboacc/files/` and applied to the disposable build tree by `scripts/install-turboacc.sh`; the setup does not download or execute the upstream setup script. The vendored integration derives from the [TurboACC project](https://github.com/mufeng05/turboacc); see its file-level notices and the acknowledgements in the README.

## Edit and maintenance rules

- Advance the OpenWrt lock only through an intentional change after preparing and building the candidate revision.
- Review vendored TurboACC changes against their upstream project before updates, and record source provenance and license notices.
- Keep third-party copyright and license notices with their source. This repository's license does not relicense third-party code.
- Keep generated upstream source and build output out of this directory and out of version control.
- Update this file when integration inputs, ownership, or their update policy changes.
