#!/usr/bin/env bash

# SPDX-FileCopyrightText: 2026 Alex Brandt
#
# SPDX-License-Identifier: MIT

# Compares every file in the module zip with its source.
#
# fflate writes the zip and verify-package.ts reads it back with fflate, so a
# bug on both sides passes there. unzip is an independent reader.

set -euo pipefail

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

expected="$work/expected"
unpacked="$work/unpacked"
mkdir "$expected"

jq --raw-output '.files[]' package.json |
  xargs cp --recursive --parents --target-directory="$expected"
# Packaging rewrites module.json, so the released copy is the source.
cp release/module.json "$expected"

unzip -q release/module.zip -d "$unpacked"
diff --recursive "$expected" "$unpacked"
