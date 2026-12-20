// SPDX-FileCopyrightText: 2025-2026 Alex Brandt
//
// SPDX-License-Identifier: MIT

import { uniqueArray } from "./arbitraries";
import * as fc from "fast-check";

describe("uniqueArray", () => {
  it("should generate unique arrays of any type", async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          minLength: fc.integer({ min: 1, max: 5 }),
          maxLength: fc.integer({ min: 6, max: 15 }),
        }),
        async (options) => {
          const intArray = (
            await fc.sample(uniqueArray(fc.integer(), options), { numRuns: 1 })
          )[0]!;
          const uniqueInts = new Set(intArray);

          const stringArray = (
            await fc.sample(uniqueArray(fc.string(), options), { numRuns: 1 })
          )[0]!;
          const uniqueStrings = new Set(stringArray);

          const intLengthValid =
            intArray.length >= options.minLength && intArray.length <= options.maxLength;
          const stringLengthValid =
            stringArray.length >= options.minLength && stringArray.length <= options.maxLength;

          const intUnique = uniqueInts.size === intArray.length;
          const stringUnique = uniqueStrings.size === stringArray.length;

          return intLengthValid && stringLengthValid && intUnique && stringUnique;
        },
      ),
    );
  });

  it("should work with complex objects", async () => {
    const objectGenerator = fc.record({
      id: fc.integer(),
      name: fc.string({ minLength: 1, maxLength: 10 }),
    });

    const objects = (
      await fc.sample(uniqueArray(objectGenerator, { minLength: 2, maxLength: 5 }), { numRuns: 1 })
    )[0]!;

    const objectStrings = objects.map((obj) => JSON.stringify(obj));
    const uniqueObjectStrings = new Set(objectStrings);

    expect(uniqueObjectStrings.size).toBe(objects.length);
    expect(objects.length).toBeGreaterThanOrEqual(2);
    expect(objects.length).toBeLessThanOrEqual(5);
  });

  it("should handle edge cases gracefully", async () => {
    // Three possible values force duplicates.
    const limitedIntGenerator = fc.integer({ min: 1, max: 3 });
    const result = await fc.sample(
      uniqueArray(limitedIntGenerator, { minLength: 1, maxLength: 3 }),
      { numRuns: 10 },
    );

    result.forEach((array) => {
      expect(array.length).toBeGreaterThanOrEqual(1);
      expect(array.length).toBeLessThanOrEqual(3);

      const unique = new Set(array);
      expect(unique.size).toBe(array.length);
    });
  });
});
