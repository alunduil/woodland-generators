# Contributing to Woodland Generators

Thank you for your interest in contributing! Woodland Generators is a pnpm
workspace holding a TypeScript package that generates resources for Root: The
Tabletop RPG.

These guidelines help get your work reviewed quickly.

## What you can contribute

The project welcomes help that improves the tool's usefulness for Root RPG
players:

- **New generators** (NPCs, clearings, adventures)
- **Foundry VTT integration** - surfacing generators inside a live world
- **Bug fixes** and **performance improvements**
- **Doc updates** and **examples**

## Your first contribution

Start with an issue labeled [good first issue][good-first-issue] or [help
wanted][help-wanted]. Both filters list work that's ready to pick up without
deep context on the codebase.

Typos and formatting fixes need no issue at all - see
[small fixes](#for-small-fixes-typos-formatting).

## Project layout

`packages/foundry-module` holds the Foundry VTT module and its generators. Put
new code there. Extract a package only when code outside the module needs to
import it.

Repository-wide docs sit in `docs/`, organized by
[Diátaxis](https://diataxis.fr): how-to guides in `docs/how-to/`, architecture
decisions in `docs/adr/`.

## Ground rules

- **Use pnpm** - the repository runs as a pnpm workspace; npm and yarn won't
  produce a working install. Run `corepack enable` once on Node 20 or newer; the
  pinned pnpm version comes from `package.json#packageManager`.
- **Install `jq`** - the `commit-msg` hook needs it and rejects every commit
  without it
- **Keep strict typing** - `tsc --noEmit` runs as a check and has to pass
- **Run the checks** before submitting - see [Checks](#checks) below
- **Keep PRs focused** - one feature or fix per PR

## Quick start

1. **Install dependencies**:

   ```bash
   corepack enable
   pnpm install
   ```

2. **Build the module**:

   ```bash
   pnpm run build
   ```

3. **Run the test suite**:

   ```bash
   pnpm test
   ```

4. **Development workflow** - rebuild and retest as you edit:

   ```bash
   pnpm --filter @woodland-generators/foundry-module build:watch
   pnpm run test:watch
   ```

## Use the devcontainer

The devcontainer installs the tools that the hooks and tests need, so you can
skip the local tool setup. Open your clone in an [editor with devcontainer
support][devcontainers].

The devcontainer has `prek` instead of `pre-commit`, so run the hooks there with
`prek run --all-files`.

To check the environment, run the smoke test inside it:

```bash
.devcontainer/smoke-test.sh
```

The smoke test checks that:

- mise has installed every tool in `mise.toml`
- every hook in `.pre-commit-config.yaml` passes on every file
- a commit in a temporary clone passes the installed hooks

## Checks

Run both before submitting. `pre-commit` doesn't run the tests:

```bash
pre-commit run --all-files   # formatting, lint, types, prose, links
pnpm test                    # Jest suite
```

Many hooks fix files in place, so re-stage anything they touch. The full hook
list lives in `.pre-commit-config.yaml`.

The `Audit production dependencies` check fails when a production dependency
carries a high or critical advisory, even if your pull request didn't touch
dependencies. Say so in the pull request. A maintainer either merges the fix
Renovate opens or [waives the advisory][waive-advisory].

## Tests

Test files mirror the module under test. Tests for
`packages/foundry-module/src/generators/name.ts` belong at
`packages/foundry-module/test/generators/name.test.ts`. Don't split tests by
feature or scenario. A file under `test/` that isn't a test is named for what it
holds, not for being shared.

Jest runs no Foundry. The `foundry` global arrives through Jest's `setupFiles`,
so don't stub it. `game` and `Hooks` vary per test and have shared stubs to
extend instead. Prefer a function that takes the narrowed `game` it needs, the
way `GeneratorMenu.register` does, over one that reads the global: its test then
builds a game rather than mutating one. Derive expected strings from
`module.json` and the language catalog, so a renamed ID or a dropped key fails
the suite.

Behaviour that needs a running Foundry goes in
`packages/foundry-module/test/manual/` as a numbered scenario, walked by hand
and recorded in your pull request.

## Commit messages

This repository follows [Conventional Commits][conventional-commits]. The
`commit-msg` git hook and the `PR Title` GitHub Actions check both enforce
conventional subjects.

Pick the type for what a GM sees. A type shown with a section cuts a release and
appears under that section in the release notes. A type with no section does
neither. Common prefixes:

- `feat:` - new user-facing feature (Added)
- `perf:` - performance improvement (Changed)
- `deprecate:` - feature that a later release removes (Deprecated)
- `revert:` - undoes an earlier change (Removed)
- `fix:` - bug fix (Fixed)
- `security:` - fix for a vulnerability (Security)
- `docs:` - documentation only
- `refactor:` - code change that neither fixes a bug nor adds a feature
- `chore:` - tooling, build, or maintenance work

A `deprecate:` commit alone cuts a patch release. For a minor, ship it with a
`feat:` commit or add a `Release-As:` footer naming the version.

Examples:

```text
feat: add character demeanor generation
chore(deps): bump typescript to 5.9.3
```

Write the pull request title for a GM. For a type shown with a section, the
squashed title becomes the release-notes entry word for word, so say what
changed in the GM's world, not how the code changed. The `PR Title` check
rejects the `foundry-module` scope: every entry comes from that package, so the
scope tells a GM nothing.

Instead of:

```text
feat(foundry-module): bundle a manifest-declared stylesheet
fix(foundry-module): respect the seed argument in name generation
```

Write:

```text
chore: bundle a manifest-declared stylesheet
fix: give the same name for the same seed
```

A change is breaking when a Foundry world or its GM notices it after upgrading.
Mark it by appending `!` after the type (for example, `feat!:`) or including a
`BREAKING CHANGE:` footer. Breaking changes include:

- A world setting is removed or renamed.
- Saved data a previous version wrote no longer loads.
- A Foundry core version is no longer supported.

Contributor tooling never breaks a world. Raising the Node or pnpm floor,
changing CI, or reworking the build isn't breaking, even when the change touches
a file under `packages/foundry-module`.

The `PR Title` check rejects `!` on a type with no section, except `refactor`,
because the release notes would announce a break they never explain.

## Releases

[How a release happens][releases] covers what merging a release pull request
does, and what the manifest URL then promises every world with the module
installed. When a release ships broken, [Withdraw a broken
release][release-withdraw] has the steps.

## Workflow and job names

A workflow's `name:` says when it runs; a job's `name:` says what it produces.
Branch protection matches the job name alone as the status-check context, not
`Workflow / Job`, so a job name has to be unique across every workflow here and
has to make sense read on its own in a checks list.

- Workflow `name:` is the trigger or cadence, and the filename is that name
  kebab-cased: `CI` in `ci.yml`, `Weekly` in `weekly.yml`. A workflow with a
  single purpose may take its subject instead until a sibling joins it, as
  `PR Title` does.
- Job `name:` is a verb phrase naming the outcome. Give the verb a concrete
  object rather than an article and an abstract noun.
- Job `id:` is the kebab identifier that `needs:` and reuse refer to. It need
  not match the name.

Give a workflow its own file only when its `on:` differs. `permissions`,
`concurrency`, `env`, and `defaults` all scope per job, so set them on a job
inside an existing file.

A matrix emits one status context per cell, so those names change shape whenever
the matrix does. Where one has to be required, add a job that depends on the
matrix and require that instead, as `ci-results` does in `ci.yml`.

Names that work:

```text
Check external links           verb, concrete object, reads alone
Build every package            verb, concrete object
Enforce Conventional Commits   verb, concrete object
```

Names that don't:

```text
Build                collides with any other workflow that builds
validate             says nothing in the required-checks picker
Run the test suite   an article and an abstract noun, no outcome
```

## How to submit changes

### For big changes

1. **Open an issue first** to discuss the approach
2. Fork the repository and create a feature branch
3. Make your changes following the code standards
4. Run the [checks](#checks)
5. Submit a pull request with a clear description

### For small fixes (typos, formatting)

- Feel free to submit directly without opening an issue first

## Architecture decisions

Changes that set technical direction get an Architecture Decision Record in
`docs/adr/`. [ADR-0000](docs/adr/0000-record-architecture-decisions.md) explains
the convention and doubles as the template. The `validate-adrs` hook checks
filename pattern, sequential numbering, the required Nygard sections, and the
allowed status values.

## Working on the Foundry module

Two how-to guides cover the module development loop:

- [Install the module into a local Foundry][foundry-install] - link the built
  bundle into your own Foundry user data directory and iterate on it.
- [Verify with Docker Compose][foundry-docker] - for contributors without a
  Foundry install on the host.

## How to report bugs or suggest features

- **Bugs**: Use the [bug report template][bug-template] and include the steps to
  reproduce, what you expected, what happened, and your environment
- **Feature ideas**: Use the [feature request template][feature-template] and
  tell what you want to accomplish, what you do today, and how it should work
- **Planned work**: Maintainers use the [work item template][work-item-template]
  for work that's broken down and ready to implement
- **Questions and chat**: Use GitHub Discussions - [Q&A][discussions-qa] for
  help requests, [Ideas][discussions-ideas] to float a feature before filing a
  request, and [General][discussions-general] for anything else

## Code review process

Woodland Generators has one maintainer, so expect a review within about a week.
Feedback arrives as GitHub review comments and may ask for changes. The
maintainer merges the PR once it's approved.

[bug-template]:
  https://github.com/alunduil/woodland-generators/issues/new?template=bug-report.yml
[conventional-commits]: https://www.conventionalcommits.org/en/v1.0.0/
[devcontainers]: https://containers.dev/supporting
[discussions-general]:
  https://github.com/alunduil/woodland-generators/discussions/categories/general
[discussions-ideas]:
  https://github.com/alunduil/woodland-generators/discussions/categories/ideas
[discussions-qa]:
  https://github.com/alunduil/woodland-generators/discussions/categories/q-a
[feature-template]:
  https://github.com/alunduil/woodland-generators/issues/new?template=feature-request.yml
[foundry-docker]: docs/how-to/verify-foundry-module-with-docker-compose.md
[foundry-install]:
  docs/how-to/install-the-foundry-module-into-a-local-foundry.md
[good-first-issue]:
  https://github.com/alunduil/woodland-generators/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22
[help-wanted]:
  https://github.com/alunduil/woodland-generators/issues?q=is%3Aissue+is%3Aopen+label%3A%22help+wanted%22
[release-withdraw]: docs/how-to/withdraw-a-broken-release.md
[releases]: docs/explanation/releases.md
[waive-advisory]: docs/how-to/waive-a-dependency-advisory.md
[work-item-template]:
  https://github.com/alunduil/woodland-generators/issues/new?template=work-item.yml
