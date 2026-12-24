# How a release happens

Woodland Generators releases one artifact: the Foundry module. Merging the
release pull request does the rest. This covers what that merge sets off and
why. For a release that shipped broken, see
[Withdraw a broken release](../how-to/withdraw-a-broken-release.md).

## One releasable package

`release-please-config.json` lists one package, `packages/foundry-module`. It's
`private`, so nothing publishes to npm. The release carries what esbuild bundles
into `dist/`.

## The release pull request

Every push to `main` runs the `Release` workflow. release-please reads the
commit subjects since the last release and keeps a pull request open with the
bump they imply. It accumulates until someone merges it. No other action cuts a
release.

`always-update` in `release-please-config.json` refreshes that pull request on
every push to `main`, including pushes that change no release notes. Its checks
therefore run against current `main`.

Before 1.0 the arithmetic is compressed: a breaking change bumps the minor
version, and so does a `feat`.

Only a commit that reaches the release notes cuts a release: a breaking change,
or a type that `changelog-sections` in `release-please-config.json` doesn't mark
`hidden`. Marking a type `hidden` stops it releasing, not only its entry.
[CONTRIBUTING](../../CONTRIBUTING.md#commit-messages) says which section each
common type lands in.

Merging produces one commit. That commit:

- writes the new version into `package.json`, and into `module.json` through the
  `extra-files` entry
- updates `packages/foundry-module/CHANGELOG.md`
- records the version in `.release-please-manifest.json`, release-please's
  memory of what it last released

release-please then tags the commit `foundry-module@x.y.z` and opens a draft
GitHub Release against it.

release-please pushes the tag with a personal access token, so the push starts
the `Tag` workflow that fills the release. A tag pushed with the default
`GITHUB_TOKEN` triggers no workflows.

## Two assets, because Foundry installs from a URL

release-please opens the release as an empty draft. Foundry installs from a
manifest URL rather than from a repository: it fetches that JSON, then downloads
the zip the JSON names. Both files have to hang off the release.

The `package-module` job assembles them with `package-release.ts`. The zip's
contents come from the `files` array in `package.json`, flattened to the zip
root, because Foundry unpacks the archive straight into
`Data/modules/woodland-generators`.

The `publish-module` job attaches them to the draft, then publishes it. The
repository has immutable releases on, so a published release's assets can't
change.

`publish-module` holds the only token that can attach release assets, so it runs
no repository or dependency code. Any step can change what later steps in its
job execute, so a compromised build dependency in that job could reach the
token.

`publish-module` waits for a maintainer to approve it in the `release`
environment. That approval is the last human check on a release. The environment
accepts only `foundry-module@*` tags, so publishing runs on the tag push.

## Built without caches

Release jobs install dependencies from the registry, never from a cache. Any run
on `main` can write the mise and pnpm caches, including a Renovate update that
merged itself. The zip bundles the module's dependencies, so a release built
from a cache would ship whatever that run left there.

## The tag and the payload have to agree

`package-release.ts` checks the version in `module.json` against the tag being
released and fails the job on a mismatch. The script runs on any checkout, so
without that check a stale working tree could ship a zip labelled with the wrong
version.

## Checked where Foundry reads it

The checks so far run against a working tree. The `verify-release` job runs
against the published release instead, reading it the way a world does and
failing when the manifest and the zip disagree or when a file the manifest
declares is missing.

The release is already published by then, so a red run is a signal to
[withdraw](../how-to/withdraw-a-broken-release.md) rather than a gate. Loading
the module in a world stays manual, because Foundry needs a license:
[Verify a published release installs](../how-to/verify-a-published-release-installs.md).

Pull requests run the manifest and file checks on the assets they assemble, so a
build that leaves `dist/` incomplete fails before merge.

## What the manifest URL promises

The `module.json` inside a release isn't the one in the repository. The
packaging script rewrites two fields:

- `download` names this release's zip. It never changes, so any given version
  stays installable.
- `manifest` names `releases/latest/download/module.json`. Every installed world
  polls it for updates.

Installs therefore follow the latest-release pointer, not the newest tag.
Cutting a release publishes to every world that already has the module.

Moving the pointer back doesn't retract anything, because Foundry only updates
upward. It offers an update when the manifest names a higher version than the
installed one, and it has no notion of a version being withdrawn. A world that
took a bad version keeps it until a higher one ships.
