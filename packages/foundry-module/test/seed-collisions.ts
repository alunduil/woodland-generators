// SPDX-FileCopyrightText: 2025-2026 Alex Brandt
//
// SPDX-License-Identifier: MIT

import { uniqueArray } from "./arbitraries";
import fc from "fast-check";

/** Keeps a property's failure rate under 1e-9 across fast-check's default 100 cases. */
const FALSE_FAILURE_PROBABILITY = 1e-11;

/** Distinct seeds, enough of them for `minimumDistinct` to accept five or more outcomes. */
export function seedSets(): fc.Arbitrary<string[]> {
  return uniqueArray(fc.string(), { minLength: 30, maxLength: 40 });
}

/**
 * The distinct outputs `seedCount` independent draws fall short of with
 * probability under `FALSE_FAILURE_PROBABILITY`, when no output is likelier than
 * 1 / `outcomeCount`. Throws when that count is one, which a generator ignoring
 * its seed also reaches.
 *
 * The chance that all draws land in some set of d outputs is at most
 * C(outcomeCount, d) * (d / outcomeCount) ^ seedCount, by the union bound.
 */
export function minimumDistinct(seedCount: number, outcomeCount: number): number {
  let ruledOut = 0;
  let sets = 1;

  for (let d = 1; d <= outcomeCount; d++) {
    sets *= (outcomeCount - d + 1) / d;

    if (sets * Math.pow(d / outcomeCount, seedCount) >= FALSE_FAILURE_PROBABILITY) {
      break;
    }

    ruledOut = d;
  }

  if (ruledOut === 0) {
    throw new Error(`${seedCount} seeds over ${outcomeCount} outcomes can't show the seed is used`);
  }

  return ruledOut + 1;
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
