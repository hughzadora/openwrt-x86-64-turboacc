# Build and Release Scripts

Navigation: [Documentation portal](../docs/README.md) · [README](../README.md)

| Script | Responsibility |
| --- | --- |
| `build-firmware` | Resolve the OpenWrt 25.12 release lock, prepare pinned feeds, install selected third-party packages and vendored integrations, seed x86-64 configuration, compile, verify artifacts, and write a manifest. `--prepare-only` stops before compilation. |
| `install-turboacc.sh` | Copy the kernel and package-version matched TurboACC overlay into an OpenWrt source tree under ignored `build/`. |
| `generate-config-seed.sh` | Authoritative non-default x86-64 generic target and package selections. |
| `publish-release` | Check artifact provenance, hosted CI, and the `v0.1.0`-based linear version sequence, then publish an immutable GitHub Release with `provenance.json`. `--dry-run` stages and checks inputs without publishing. |
| `repository-check` | Run required-file, shell/Python syntax, executable-bit, pinned Action, formatting, and Markdown link checks. |
| `check-format` | Check tracked text files for CRLF, missing final newline, missing files, and trailing whitespace. |
| `check-links` | Check relative Markdown paths and heading anchors without following links outside the repository. |
| `commit-msg-check` | Validate one Conventional Commit message with non-empty `Why:` and `How:` sections. |
| `commit-policy-check` | Validate commit messages in a Git revision range. |
| `commit-policy-ci` | Select the appropriate commit range for hosted pull request or push events. |
| `pull-request-check` | Require an issue reference plus `## Summary` and `## Validation` sections. |

The native Git hook `.githooks/commit-msg` delegates to `commit-msg-check`. Enable it with `git config core.hooksPath .githooks`. Hosted CI runs the same project-native checks.

Generated source and build state belong under ignored `build/`. Keep release publication separate from local compilation and do not overwrite an existing release tag.
