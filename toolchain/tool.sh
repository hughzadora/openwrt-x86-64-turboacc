#!/usr/bin/env bash
set -euo pipefail
CACHE=${XDG_CACHE_HOME:-${HOME}/.cache}/openwrt-turboacc/tools
mkdir -p "$CACHE"
name=${1:?usage: toolchain/tool.sh <shellcheck|actionlint|gitleaks|editorconfig-checker> [args...]}
shift
case "$name" in
  shellcheck) version=0.12.0; archive=shellcheck-v0.12.0.linux.x86_64.tar.xz; binary=shellcheck; url=https://github.com/koalaman/shellcheck/releases/download/v0.12.0/shellcheck-v0.12.0.linux.x86_64.tar.xz; expected=28827970d4166f58329182a0593f506ea54b40e34f18414ff43392baff9dc754 ;;
  actionlint) version=1.7.12; archive=actionlint_1.7.12_linux_amd64.tar.gz; binary=actionlint; url=https://github.com/rhysd/actionlint/releases/download/v1.7.12/actionlint_1.7.12_linux_amd64.tar.gz; expected=8aca8db96f1b94770f1b0d72b6dddcb1ebb8123cb3712530b08cc387b349a3d8 ;;
  gitleaks) version=8.30.1; archive=gitleaks_8.30.1_linux_x64.tar.gz; binary=gitleaks; url=https://github.com/gitleaks/gitleaks/releases/download/v8.30.1/gitleaks_8.30.1_linux_x64.tar.gz; expected=551f6fc83ea457d62a0d98237cbad105af8d557003051f41f3e7ca7b3f2470eb ;;
  editorconfig-checker) version=4.1.0; archive=editorconfig-checker-linux-amd64.tar.gz; binary=editorconfig-checker; url=https://github.com/editorconfig-checker/editorconfig-checker/releases/download/v4.1.0/editorconfig-checker-linux-amd64.tar.gz; expected=2f83e123eaa339172d06548ed726a969d774965b4ddc76cad314959080c2337e ;;
  *) printf 'unsupported pinned tool: %s\n' "$name" >&2; exit 2 ;;
esac
install_dir="$CACHE/$name-$version"
if [ ! -x "$install_dir/$binary" ]; then
  mkdir -p "$install_dir"
  tmp=$(mktemp -d "$CACHE/.${name}.XXXXXX")
  trap 'rm -rf "$tmp"' EXIT
  curl --fail --silent --show-error --location "$url" --output "$tmp/$archive"
  printf '%s  %s\n' "$expected" "$tmp/$archive" | sha256sum --check --status
  case "$archive" in *.xz) tar -xJf "$tmp/$archive" -C "$tmp" ;; *.gz) tar -xzf "$tmp/$archive" -C "$tmp" ;; esac
  found=$(find "$tmp" -type f -name "$binary" -print -quit)
  [ -n "$found" ] || { printf 'binary missing from verified archive\n' >&2; exit 1; }
  install -m 0755 "$found" "$install_dir/$binary"
fi
if [ "$name" = actionlint ]; then
  "$0" shellcheck --version >/dev/null
  PATH="$CACHE/shellcheck-0.12.0:$PATH"
  export PATH
fi
exec "$install_dir/$binary" "$@"
