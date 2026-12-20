// SPDX-FileCopyrightText: 2025-2026 Alex Brandt
//
// SPDX-License-Identifier: MIT

import { uniqueArray } from "./arbitraries";
import fc from "fast-check";

/** Keeps a property's failure rate under 1e-9 across fast-check's default 100 cases. */
const FALSE_FAILURE_PROBABILITY = 1e-11;

/** Enough seeds for `minimumDistinct` to accept five or more outcomes. */
export const SEED_COUNT = { min: 30, max: 40 };

/** Sets of distinct seeds, sized within `SEED_COUNT`. */
export function seedSets(): fc.Arbitrary<string[]> {
  return uniqueArray(fc.string(), { minLength: SEED_COUNT.min, maxLength: SEED_COUNT.max });
}

/**
 * Upper bound on the chance that `seedCount` independent draws all land in some
 * set of `distinct` outputs, when no output is likelier than 1 / `outcomeCount`.
 * The union bound: C(outcomeCount, distinct) * (distinct / outcomeCount) ^ seedCount.
 */
function confinementBound(distinct: number, seedCount: number, outcomeCount: number): number {
  let sets = 1;

  for (let i = 1; i <= distinct; i++) {
    sets *= (outcomeCount - i + 1) / i;
  }

  return sets * Math.pow(distinct / outcomeCount, seedCount);
}

/**
 * The distinct outputs `seedCount` independent draws fall short of with
 * probability under `FALSE_FAILURE_PROBABILITY`, when no output is likelier than
 * 1 / `outcomeCount`. Throws when that count is one, which a generator ignoring
 * its seed also reaches.
 */
export function minimumDistinct(seedCount: number, outcomeCount: number): number {
  let distinct = 1;

  while (confinementBound(distinct, seedCount, outcomeCount) < FALSE_FAILURE_PROBABILITY) {
    distinct++;
  }

  if (distinct === 1) {
    throw new Error(`${seedCount} seeds over ${outcomeCount} outcomes can't show the seed is used`);
  }

  return distinct;
}

/**
 * Whether `generate` spreads `seeds` over at least `minimumDistinct` outputs.
 * Outputs compare by identity, so map structured results to a string.
 */
export function spreadsSeeds<T>(
  seeds: string[],
  outcomeCount: number,
  generate: (seed: string) => T,
): boolean {
  return new Set(seeds.map(generate)).size >= minimumDistinct(seeds.length, outcomeCount);
}
