# Contributing

## Scope

Changes should preserve the supported OpenWrt 25.12 stable x86/64 generic build contract. For build-affecting changes, explain the user-visible result, source revision assumptions, and recovery implications. Update README or focused documentation when supported behavior changes.

## Local workflow

1. Create a task branch from `main` and keep the change focused.
2. Inspect the relevant build scripts, config seed, and upstream source behavior.
3. Run the repository gate:

   ```sh
   ./scripts/repository-check
   ```

4. For build-contract changes, validate preparation when the required upstream inputs are available:

   ```sh
   ./scripts/build-firmware --channel stable --prepare-only
   ```

5. For changes that alter image contents or build behavior, perform a full build and record the exact source and repository revisions from the manifest.
6. Open a pull request with `## Summary` and `## Validation`, referencing the issue that owns the work.

## Commit messages

Use Conventional Commits and include non-empty `Why:` and `How:` sections in the body:

```text
feat(build): select TurboACC packages for x86-64

Why:
The supported image needs the TurboACC application and its kernel dependencies.

How:
Update the authoritative configuration seed and verify the prepared x86-64 config.
```

Enable local enforcement once per clone:

```sh
git config core.hooksPath .githooks
```

The same policy is checked by hosted CI. Real merge commits are exempt; authored commits are not.

## Pull requests

- Describe scope and user-visible behavior in `## Summary`.
- List exact commands and results in `## Validation`; identify any check that could not run.
- Include build manifest and checksum evidence for build-affecting changes when available.
- Do not include generated firmware, private keys, credentials, private network data, or unrelated OpenWrt source changes.
- Do not describe compilation as proof of physical boot, upgrade, or recovery acceptance.
