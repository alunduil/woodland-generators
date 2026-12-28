// SPDX-FileCopyrightText: 2025-2026 Alex Brandt
//
// SPDX-License-Identifier: MIT

import { uniqueArray } from "./arbitraries";
import * as fc from "fast-check";

/** Keeps a correct generator's failure rate under 1e-9 across fast-check's default 100 cases. */
const FALSE_FAILURE_PROBABILITY = 1e-11;

/** Enough seeds for `minimumDistinct` to accept five or more outcomes. */
export const SEED_COUNT = { min: 30, max: 40 };

export function seedSets(): fc.Arbitrary<string[]> {
  return uniqueArray(fc.string(), { minLength: SEED_COUNT.min, maxLength: SEED_COUNT.max });
}

/**
 * Union bound on the chance that `seedCount` independent draws give at most
 * `distinct` different outputs. No output may be likelier than 1 / `outcomeCount`.
 */
function confinementBound(distinct: number, seedCount: number, outcomeCount: number): number {
  let sets = 1;

  for (let i = 1; i <= distinct; i++) {
    sets *= (outcomeCount - i + 1) / i;
  }

  return sets * Math.pow(distinct / outcomeCount, seedCount);
}

/**
 * How many distinct outputs to demand of a generator given `seedCount` seeds. A
 * correct generator gives fewer with probability under `FALSE_FAILURE_PROBABILITY`.
 * Throws when the answer is one, because a generator that ignores its seed gives
 * one too.
 */
export function minimumDistinct(seedCount: number, outcomeCount: number): number {
  let distinct = 1;

  while (confinementBound(distinct, seedCount, outcomeCount) < FALSE_FAILURE_PROBABILITY) {
    distinct++;
  }

  if (distinct === 1) {
    throw new Error(
      `${seedCount} seeds over ${outcomeCount} outcomes can't detect an ignored seed`,
    );
  }

  return distinct;
}

/**
 * Whether `generate` gives enough distinct outputs to show that it uses its seed.
 * No output may be likelier than 1 / `outcomeCount`. Objects compare by identity,
 * so map structured results to a string.
 */
export function spreadsSeeds<T>(
  seeds: string[],
  outcomeCount: number,
  generate: (seed: string) => T,
): boolean {
  return new Set(seeds.map(generate)).size >= minimumDistinct(seeds.length, outcomeCount);
}
