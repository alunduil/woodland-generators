// SPDX-FileCopyrightText: 2025-2026 Alex Brandt
//
// SPDX-License-Identifier: MIT

import { generateName, CHARACTER_NAMES } from "../../src/generators/name";
import { seedSets, spreadsSeeds } from "../seed-collisions";
import * as fc from "fast-check";

describe("generateName", () => {
  describe("property: deterministic generation", () => {
    it("should return the same name for the same seed", async () => {
      await fc.assert(
        fc.asyncProperty(fc.string(), (seed) => {
          const name1 = generateName({ seed });
          const name2 = generateName({ seed });
          return name1 === name2;
        }),
      );
    });

    it("should return different names for different seeds", async () => {
      await fc.assert(
        fc.asyncProperty(seedSets(), (seeds) =>
          spreadsSeeds(seeds, CHARACTER_NAMES.length, (seed) => generateName({ seed })),
        ),
      );
    });
  });

  describe("property: user name injection", () => {
    it("should return provided name regardless of seed", async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.string(),
          fc.string().filter((s) => s.length > 0),
          (seed, providedName) => {
            const result = generateName({ seed, name: providedName });
            return result === providedName;
          },
        ),
      );
    });
  });

  describe("property: valid name selection", () => {
    it("should always return a name from the valid set", async () => {
      const validNames = [...CHARACTER_NAMES];

      await fc.assert(
        fc.asyncProperty(fc.string(), (seed) => {
          const result = generateName({ seed });
          return (validNames as readonly string[]).includes(result);
        }),
      );
    });
  });
});
