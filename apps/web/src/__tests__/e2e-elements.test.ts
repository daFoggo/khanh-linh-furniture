import { expect, test, vi } from "vite-plus/test"

import {
  checkElements,
  missingPairs,
  requireElements,
  requireMatches,
} from "../../e2e/helpers/elements"

test("requireMatches refuses an empty list", () => {
  expect(() => requireMatches([], "[data-slot=card]")).toThrow(
    "Expected at least one element for [data-slot=card]"
  )
  expect(requireMatches(["one"], "[data-slot=card]")).toEqual(["one"])
})

test("missingPairs names every selector pair that was never matched", () => {
  const pairs = [
    ["[data-slot=frame]", "[data-slot=card]"],
    ["[data-slot=dropdown-menu-content]", "[role=menuitem]"],
  ] as const
  expect(missingPairs(pairs, new Set())).toEqual([
    "[data-slot=frame] -> [data-slot=card]",
    "[data-slot=dropdown-menu-content] -> [role=menuitem]",
  ])
  expect(
    missingPairs(pairs, new Set(["[data-slot=frame] -> [data-slot=card]"]))
  ).toEqual(["[data-slot=dropdown-menu-content] -> [role=menuitem]"])
  expect(
    missingPairs(
      pairs,
      new Set([
        "[data-slot=frame] -> [data-slot=card]",
        "[data-slot=dropdown-menu-content] -> [role=menuitem]",
      ])
    )
  ).toEqual([])
})

test("checkElements and requireElements fail when a locator matches nothing", async () => {
  const empty = {
    count: vi.fn<() => Promise<number>>().mockResolvedValue(0),
    evaluateAll: vi.fn<() => Promise<string[]>>().mockResolvedValue([]),
  }
  await expect(
    // @ts-expect-error -- minimal Locator stub for unit test
    checkElements(empty, "menu buttons", () => [])
  ).rejects.toThrow("Expected at least one element for menu buttons")
  await expect(
    // @ts-expect-error -- minimal Locator stub for unit test
    requireElements(empty, "folded controls")
  ).rejects.toThrow("Expected at least one element for folded controls")
  expect(empty.evaluateAll).not.toHaveBeenCalled()

  const present = {
    count: vi.fn<() => Promise<number>>().mockResolvedValue(2),
    evaluateAll: vi.fn<() => Promise<string[]>>().mockResolvedValue(["ok"]),
  }
  await expect(
    // @ts-expect-error -- minimal Locator stub for unit test
    checkElements(present, "menu buttons", () => [])
  ).resolves.toEqual(["ok"])
  await expect(
    // @ts-expect-error -- minimal Locator stub for unit test
    requireElements(present, "folded controls")
  ).resolves.toBe(present)
  expect(present.evaluateAll).toHaveBeenCalledTimes(1)
})
