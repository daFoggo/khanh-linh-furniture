import type { Locator } from "@playwright/test"

export function requireMatches<T>(
  matches: readonly T[],
  description: string
): readonly T[] {
  if (matches.length === 0) {
    throw new Error(`Expected at least one element for ${description}`)
  }
  return matches
}

export function missingPairs(
  expected: readonly (readonly [string, string])[],
  matched: ReadonlySet<string>
) {
  return expected
    .map(([outside, inside]) => `${outside} -> ${inside}`)
    .filter((pair) => !matched.has(pair))
}

export async function requireElements(locator: Locator, description: string) {
  if ((await locator.count()) === 0) {
    throw new Error(`Expected at least one element for ${description}`)
  }
  return locator
}

export async function checkElements<R>(
  locator: Locator,
  description: string,
  evaluate: (elements: (SVGElement | HTMLElement)[]) => R
): Promise<R> {
  return (await requireElements(locator, description)).evaluateAll(evaluate)
}
