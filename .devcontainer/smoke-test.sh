#!/bin/bash

# SPDX-FileCopyrightText: 2026 Alex Brandt
#
# SPDX-License-Identifier: MIT

set -euo pipefail

check_tools_installed() {
  echo "==> Checking for missing tools"
  # Unlike `mise ls --missing`, this also fails on a tool that mise.lock lacks.
  mise install --dry-run-code
}

check_hooks_pass() {
  echo "==> Running the hooks on every file"
  # A new Codespace has main checked out, which no-commit-to-branch rejects.
  SKIP=no-commit-to-branch prek run --all-files --show-diff-on-failure
}

# A temporary clone protects the caller's branch and index.
check_commit_succeeds() (
  echo "==> Committing with the installed hooks"
  # git commit succeeds silently when no hook is installed.
  git hook list pre-commit

  # Hooks can live in the hooks directory or in the repository's git config.
  hooks=$(realpath "$(git rev-parse --git-path hooks)")
  config=$(realpath "$(git rev-parse --git-path config)")
  scratch=$(mktemp -d)
  trap 'rm -rf "$scratch"' EXIT
  git clone --quiet . "$scratch"
  cd "$scratch"
  cp "$config" .git/config
  git config core.hooksPath "$hooks"

  export MISE_TRUSTED_CONFIG_PATHS="$scratch"
  pnpm install --frozen-lockfile --prefer-offline
  git switch --quiet --create smoke-test

  echo "# Smoke test" >smoke-test.md
  git add smoke-test.md
  git -c user.name=smoke-test -c user.email=smoke-test@localhost \
    commit --no-gpg-sign --message "chore: smoke-test the devcontainer"
)

cd "$(dirname "$0")/.."
check_tools_installed
check_hooks_pass
check_commit_succeeds
echo "==> Smoke test passed"
