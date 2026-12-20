// SPDX-FileCopyrightText: 2025-2026 Alex Brandt
//
// SPDX-License-Identifier: MIT

import { minimumDistinct, SEED_COUNT, seedSets, spreadsSeeds } from "./seed-collisions";
import fc from "fast-check";

/** Exact probability that uniform draws give fewer than `limit` distinct outputs. */
function probabilityBelow(limit: number, seedCount: number, outcomeCount: number): number {
  let byDistinct = [1];

  for (let draw = 0; draw < seedCount; draw++) {
    const next = new Array<number>(byDistinct.length + 1).fill(0);
    byDistinct.forEach((probability, distinct) => {
      next[distinct]! += (probability * distinct) / outcomeCount;
      next[distinct + 1]! += (probability * (outcomeCount - distinct)) / outcomeCount;
    });
    byDistinct = next;
  }

  return byDistinct.slice(0, limit).reduce((sum, probability) => sum + probability, 0);
}

describe("minimumDistinct", () => {
  it("should fail a uniform generator less than once in 1e11 seed sets", () => {
    fc.assert(
      fc.property(
        fc.integer(SEED_COUNT),
        fc.integer({ min: 5, max: 225 }),
        (seedCount, outcomeCount) =>
          probabilityBelow(minimumDistinct(seedCount, outcomeCount), seedCount, outcomeCount) <
          1e-11,
      ),
    );
  });

  it("should throw when too few seeds could tell a constant generator apart", () => {
    expect(() => minimumDistinct(5, 22)).toThrow("can't show the seed is used");
    expect(() => minimumDistinct(30, 1)).toThrow("can't show the seed is used");
  });
});

describe("spreadsSeeds", () => {
  it("should reject a generator that ignores its seed", () => {
    fc.assert(
      fc.property(
        seedSets(),
        fc.integer({ min: 5, max: 225 }),
        (seeds, outcomeCount) => !spreadsSeeds(seeds, outcomeCount, () => "constant"),
      ),
    );
  });

  it("should reject a generator that reaches few of its outcomes", () => {
    fc.assert(
      fc.property(
        seedSets(),
        (seeds) => !spreadsSeeds(seeds, 100, (seed) => seeds.indexOf(seed) % 5),
      ),
    );
  });

  it("should accept a generator that gives every seed its own output", () => {
    fc.assert(fc.property(seedSets(), (seeds) => spreadsSeeds(seeds, 100, (seed) => seed)));
  });
});
