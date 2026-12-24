set shell := ["bash", "-euo", "pipefail", "-c"]

check:
    bun run check
    bun scripts/test-release-evidence.mjs
    bun scripts/test-release-publisher.mjs
    uv tool run rumdl==0.4.3 check --disable MD013 .
    uv tool run typos==1.53.0 . --exclude 'patches/**'
    uv tool run semgrep==1.190.0 scan --config auto scripts
    toolchain/tool.sh gitleaks protect --staged --redact
    git ls-files -co --exclude-standard | while IFS= read -r file; do case "$file" in LICENSE|patches/*|node_modules/*|build/*) continue ;; esac; toolchain/tool.sh editorconfig-checker "$file"; done
    toolchain/tool.sh shellcheck --severity=style scripts/build-firmware scripts/install-turboacc.sh toolchain/tool.sh patches/defaults/97-package-mirror patches/defaults/99-router-side-router
    toolchain/tool.sh actionlint .github/workflows/*.yml
    bun run scripts/check-workflows.mjs

format:
    bun run format

format-check:
    bun run format:check

prepare:
    ./scripts/build-firmware --channel stable --prepare-only

build:
    ./scripts/build-firmware --channel stable

release-dry-run:
    bun run scripts/publish-release.mjs --dry-run

action-pins:
    bun run scripts/check-workflows.mjs
