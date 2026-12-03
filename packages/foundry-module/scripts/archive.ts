// SPDX-FileCopyrightText: 2025-2026 Alex Brandt
//
// SPDX-License-Identifier: MIT

// What a module.json and the module.zip it names have to satisfy for Foundry
// to install them. verify-package.ts applies these to the assets a build
// assembles, verify-release.ts to the assets a release serves.

import type { Unzipped } from "fflate";

import { MANIFEST } from "./release";

/** The manifest fields that name files Foundry loads from the unpacked zip. */
interface DeclaringManifest {
  esmodules?: string[];
  styles?: string[];
  languages?: { path: string }[];
}

/** A manifest and an archive, each with the location error messages name it by. */
export interface ReleaseAssets {
  manifestText: string;
  manifestAt: string;
  archive: Unzipped;
  archiveAt: string;
}

/**
 * The two assets upload separately, so a stale one can land beside a fresh one.
 * Foundry reads the standalone copy to decide and the packaged copy to run.
 */
const assertCopiesAgree = ({
  manifestText,
  manifestAt,
  archive,
  archiveAt,
}: ReleaseAssets): void => {
  const packaged = archive[MANIFEST];

  if (packaged === undefined) {
    throw new Error(`${archiveAt} unpacks without a ${MANIFEST} at its root.`);
  }

  if (Buffer.from(packaged).toString("utf8") !== manifestText) {
    throw new Error(`The ${MANIFEST} in ${archiveAt} differs from the one at ${manifestAt}.`);
  }
};

/** Every path the manifest promises Foundry will find after unpacking. */
const declaredPaths = (manifest: DeclaringManifest): string[] => [
  ...(manifest.esmodules ?? []),
  ...(manifest.styles ?? []),
  ...(manifest.languages ?? []).map((language) => language.path),
];

const assertDeclaredFilesPresent = ({ manifestText, archive, archiveAt }: ReleaseAssets): void => {
  const manifest = JSON.parse(manifestText) as DeclaringManifest;
  const missing = declaredPaths(manifest).filter((path) => !(path in archive));

  if (missing.length > 0) {
    throw new Error(`${MANIFEST} declares ${missing.join(", ")}, absent from ${archiveAt}.`);
  }
};

export const assertArchiveInstallable = (assets: ReleaseAssets): void => {
  assertCopiesAgree(assets);
  assertDeclaredFilesPresent(assets);
};
