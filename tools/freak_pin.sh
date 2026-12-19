#!/bin/sh
# Print the FREAK toolchain pin as shell assignments, read from the Dockerfile
# ARGs so the image and CI always build with the same compiler.
#   eval "$(sh tools/freak_pin.sh)"  ->  FREAK_VERSION, FREAK_SHA256_X64, FREAK_SHA256_ARM64
set -eu
here=$(dirname "$0")
sed -n 's/^ARG \(FREAK_VERSION\|FREAK_SHA256_X64\|FREAK_SHA256_ARM64\)=\(.*\)$/\1=\2/p' "$here/../Dockerfile"
