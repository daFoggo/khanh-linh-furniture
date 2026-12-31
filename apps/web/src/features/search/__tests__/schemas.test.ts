import { expect, test } from "vite-plus/test"

import { suggestSchema } from "../schemas"

test("suggestSchema accepts up to 100 characters and rejects longer input", () => {
  expect(suggestSchema.safeParse({ q: "a".repeat(100) }).success).toBe(true)
  expect(suggestSchema.safeParse({ q: "a".repeat(101) }).success).toBe(false)
})
