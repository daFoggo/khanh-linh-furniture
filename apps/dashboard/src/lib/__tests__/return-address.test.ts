import { expect, test } from "vite-plus/test"

import { returnAddress } from "../return-address"

test.each([
  ["/dashboard/account?a=1", "/dashboard/account?a=1"],
  ["/dashboard/login", "/dashboard"],
  ["/dashboard/login/", "/dashboard"],
  ["/dashboard/login?redirect=/dashboard/login", "/dashboard"],
  ["/dashboard/login-help", "/dashboard/login-help"],
  ["/dashboard/video/login", "/dashboard/video/login"],
  ["/dashboard/login#x", "/dashboard"],
  ["/dashboard/vi/account", "/dashboard/vi/account"],
])(
  "after a sign-in asked for from %j the visitor sees %s",
  (asked, expected) => {
    expect(returnAddress(asked)).toBe(expected)
  }
)
