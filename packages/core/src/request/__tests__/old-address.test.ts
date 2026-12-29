import { expect, test } from "vite-plus/test"

import { movedAddress } from "../old-address"

test.each([
  ["/vi", "/"],
  ["/vi/", "/"],
  ["/vi?a=1", "/?a=1"],
  [
    "/vi/login?redirect=%2Fvi%2Fx&error=ended",
    "/login?redirect=%2Fvi%2Fx&error=ended",
  ],
  ["/dashboard/vi", "/dashboard/"],
  ["/dashboard/vi/password?a=1", "/dashboard/password?a=1"],
  ["/vi/dashboard/vi/faqs", "/dashboard/vi/faqs"],
  ["/vi//evil.test", "/evil.test"],
  [String.raw`/vi/\/\evil.test`, "/evil.test"],
  ["/vi/.//evil.test", "/evil.test"],
  ["/vi/%5Cevil.test", "/%5Cevil.test"],
  ["/vi/vi//evil.test", "/vi//evil.test"],
  ["/dashboard/vi//evil.test", "/dashboard/evil.test"],
])("%s moved to %s, on this site", (old, target) => {
  const moved = movedAddress(`https://app.test${old}`) ?? ""
  expect(moved).toBe(target)
  expect(new URL(moved, "https://app.test").origin).toBe("https://app.test")
})

test.each([
  "/",
  "/video",
  "/dashboard",
  "/dashboard/video",
  "/en",
  "/a/vi",
  "/VI",
])("%s stays", (address) => {
  expect(movedAddress(`https://app.test${address}`)).toBeUndefined()
})
