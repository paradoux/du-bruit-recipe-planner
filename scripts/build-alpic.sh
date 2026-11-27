#!/bin/sh
set -eu

# Alpic's Node build image can build the app without a preinstalled Go toolchain.
if command -v go >/dev/null 2>&1; then
  exec npm run build
fi

version=1.25.5
case "$(uname -s):$(uname -m)" in
  Linux:x86_64)
    arch=amd64
    checksum=9e9b755d63b36acf30c12a9a3fc379243714c1c6d3dd72861da637f336ebb35b
    ;;
  Linux:aarch64)
    arch=arm64
    checksum=b00b694903d126c588c378e72d3545549935d3982635ba3f7a964c9fa23fe3b9
    ;;
  *)
    echo "Install Go 1.25 or later for this platform." >&2
    exit 1
    ;;
esac

toolchain=$(mktemp -d)
trap 'rm -rf "$toolchain"' EXIT
archive="$toolchain/go.tar.gz"
curl --fail --silent --show-error --location --retry 3 "https://go.dev/dl/go$version.linux-$arch.tar.gz" --output "$archive"
printf '%s  %s\n' "$checksum" "$archive" | sha256sum --check --status
node --input-type=module -e '
  import { x } from "tar";
  await x({ file: process.argv[1], cwd: process.argv[2] });
' "$archive" "$toolchain"
PATH="$toolchain/go/bin:$PATH" npm run build
