// SPDX-FileCopyrightText: 2025-2026 Alex Brandt
//
// SPDX-License-Identifier: MIT

// Reads back the assets package-release.ts assembled, so a build that leaves
// dist/ empty or partial fails before release rather than after.

import { readFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { unzipSync } from "fflate";

import { assertArchiveInstallable } from "./archive";
import { ARCHIVE, MANIFEST, OUT_DIR } from "./release";

const main = async (): Promise<void> => {
  const outDir = join(resolve(fileURLToPath(import.meta.url), "../.."), OUT_DIR);
  const manifestAt = join(outDir, MANIFEST);
  const archiveAt = join(outDir, ARCHIVE);

  assertArchiveInstallable({
    manifestText: await readFile(manifestAt, "utf8"),
    manifestAt,
    archive: unzipSync(await readFile(archiveAt)),
    archiveAt,
  });

  console.log(`${archiveAt} installs as ${manifestAt} declares`);
};

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
