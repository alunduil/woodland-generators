#!/usr/bin/env bash

# SPDX-FileCopyrightText: 2026 Alex Brandt
#
# SPDX-License-Identifier: MIT

# Compares every file in the module zip with its source.
#
# Extracts with unzip because fflate writes the zip, and verify-package.ts
# misses any bug that fflate's reader and writer share.

set -euo pipefail

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

expected="$work/expected"
unpacked="$work/unpacked"
mkdir "$expected"

jq --raw-output '.files[]' package.json |
  xargs cp --recursive --parents --target-directory="$expected"
# Packaging rewrites module.json, so compare the released copy.
cp release/module.json "$expected"

unzip -q release/module.zip -d "$unpacked"
diff --recursive "$expected" "$unpacked"
