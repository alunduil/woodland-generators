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
  # no-commit-to-branch rejects main, the branch that a fresh clone checks out.
  SKIP=no-commit-to-branch prek run --all-files --show-diff-on-failure
}

clone_with_installed_hooks() {
  local target=$1 hooks
  hooks=$(realpath "$(git rev-parse --git-path hooks)")
  git clone --quiet . "$target"
  # Hooks can live in the repository's git config or in the hooks directory.
  cp "$(git rev-parse --git-path config)" "$target/.git/config"
  git -C "$target" config core.hooksPath "$hooks"
}

commit_on_scratch_branch() {
  git switch --quiet --create smoke-test
  echo "# Smoke test" >smoke-test.md
  git add smoke-test.md
  git -c user.name=smoke-test -c user.email=smoke-test@localhost \
    commit --no-gpg-sign --message "chore: smoke-test the devcontainer"
}

# A temporary clone protects the caller's branch and index.
check_commit_succeeds() (
  echo "==> Committing with the installed hooks"
  # git commit succeeds silently when no hook is installed.
  git hook list pre-commit

  scratch=$(mktemp -d)
  trap 'rm -rf "$scratch"' EXIT
  clone_with_installed_hooks "$scratch"
  cd "$scratch"
  export MISE_TRUSTED_CONFIG_PATHS="$scratch"
  pnpm install --frozen-lockfile --prefer-offline
  commit_on_scratch_branch
)

cd "$(dirname "$0")/.."
check_tools_installed
check_hooks_pass
check_commit_succeeds
echo "==> Smoke test passed"
