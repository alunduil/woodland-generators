// SPDX-FileCopyrightText: 2025-2026 Alex Brandt
//
// SPDX-License-Identifier: MIT

import * as fc from "fast-check";

export function uniqueArray<T>(
  generator: fc.Arbitrary<T>,
  options?: { minLength?: number; maxLength?: number },
): fc.Arbitrary<T[]> {
  const { minLength = 1, maxLength = 10 } = options ?? {};

  return fc.integer({ min: minLength, max: maxLength }).chain((targetLength) => {
    const generateCount = Math.min(targetLength * 2, 50);

    return fc
      .array(generator, { minLength: generateCount, maxLength: generateCount })
      .map((arr) => {
        const uniqueItems = Array.from(new Set(arr));
        return uniqueItems.slice(0, targetLength);
      })
      .filter((arr) => arr.length >= minLength);
  });
}
