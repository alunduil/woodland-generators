// SPDX-FileCopyrightText: 2025-2026 Alex Brandt
//
// SPDX-License-Identifier: MIT

import { generateSpecies, EXTENDED_WOODLAND_SPECIES } from "../../src/generators/species";
import { uniqueArray } from "../arbitraries";
import { seedSets, spreadsSeeds } from "../seed-collisions";
import * as fc from "fast-check";
import { root } from "../../src/logging";

describe("generateSpecies", () => {
  beforeEach(() => {
    root.level = "silent";
  });

  describe("user input behavior", () => {
    it("should return user species when provided and valid (including 'other')", async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.string(),
          uniqueArray(
            fc.string({ minLength: 1 }).filter((s) => s !== "other"),
            { minLength: 1, maxLength: 5 },
          ),
          (seed, baseChoices) => {
            const choices = [...baseChoices, "other"];
            const userSpecies = choices[0]!;
            const species = generateSpecies({ seed, choices, species: userSpecies });
            return species === userSpecies;
          },
        ),
      );
    });

    it("should return user species when valid and no 'other' in choices", async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.string(),
          uniqueArray(
            fc.string({ minLength: 1 }).filter((s) => s !== "other"),
            { minLength: 1, maxLength: 5 },
          ),
          (seed, baseChoices) => {
            const userSpecies = baseChoices[0]!;
            const result = generateSpecies({ seed, choices: baseChoices, species: userSpecies });
            return result === userSpecies;
          },
        ),
      );
    });

    it("should accept any user species when 'other' is present (carte blanche)", async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.string(),
          uniqueArray(
            fc.string({ minLength: 1 }).filter((s) => s !== "other"),
            { minLength: 1, maxLength: 5 },
          ).chain((baseChoices) =>
            fc
              .string({ minLength: 1 })
              .filter((s) => s !== "other" && !baseChoices.includes(s))
              .map((userSpecies) => [baseChoices, userSpecies] as const),
          ),
          (seed, [baseChoices, userSpecies]) => {
            const choices = [...baseChoices, "other"];

            const result = generateSpecies({ seed, choices, species: userSpecies });
            return result === userSpecies;
          },
        ),
      );
    });
  });

  describe("'other' expansion behavior", () => {
    it("should expand 'other' when user explicitly selects it", async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.string(),
          uniqueArray(
            fc.string({ minLength: 1 }).filter((s) => s !== "other"),
            { minLength: 1, maxLength: 5 },
          ),
          (seed, baseChoices) => {
            const choices = [...baseChoices, "other"];

            const result = generateSpecies({ seed, choices, species: "other" });
            return (EXTENDED_WOODLAND_SPECIES as readonly string[]).includes(result);
          },
        ),
      );
    });

    it("should expand to extended species when 'other' is randomly selected", async () => {
      await fc.assert(
        fc.asyncProperty(fc.string(), (seed) => {
          const choices = ["other"];
          const species = generateSpecies({ seed, choices });
          return (EXTENDED_WOODLAND_SPECIES as readonly string[]).includes(species);
        }),
      );
    });

    it("should be deterministic when expanding 'other'", async () => {
      await fc.assert(
        fc.asyncProperty(fc.string(), (seed) => {
          const choices = ["other"];
          const species1 = generateSpecies({ seed, choices });
          const species2 = generateSpecies({ seed, choices });
          return species1 === species2;
        }),
      );
    });

    it("should return different species for different seeds with 'other' singleton", async () => {
      await fc.assert(
        fc.asyncProperty(seedSets(), (seeds) =>
          spreadsSeeds(seeds, EXTENDED_WOODLAND_SPECIES.length, (seed) =>
            generateSpecies({ seed, choices: ["other"] }),
          ),
        ),
      );
    });
  });

  describe("output validation", () => {
    it("should always return a species from the valid universe (choices + extended species)", async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.string(),
          uniqueArray(fc.string({ minLength: 1 }), { minLength: 1, maxLength: 20 }),
          (seed, choices) => {
            const species = generateSpecies({ seed, choices });
            const validUniverse = [...choices, ...EXTENDED_WOODLAND_SPECIES];
            return validUniverse.includes(species);
          },
        ),
      );
    });
  });
});
