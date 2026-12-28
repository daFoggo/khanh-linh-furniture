import { expect, test, vi } from "vite-plus/test"

import { createAppStart } from "../start"

vi.mock("../instance.server", () => ({ auth: {} }))
vi.mock("@workspace/core/env", () => ({ env: {} }))

async function send(
  method: string,
  headers: Record<string, string>,
  handlerType: "serverFn" | "router",
  path = "/api/x"
) {
  const { requestMiddleware } = await createAppStart(
    () => "https://app.test"
  ).getOptions()
  const result: unknown = await requestMiddleware?.[1]?.options.server?.({
    // @ts-expect-error -- Start's own result type is internal
    next: async () => "passed",
    handlerType,
    request: new Request(`https://app.test${path}`, { method, headers }),
  })
  return result instanceof Response ? result.status : result
}

test.each(["POST", "PUT", "PATCH", "DELETE"])(
  "another site cannot %s to a server route",
  async (method) => {
    expect(await send(method, { Origin: "https://evil.test" }, "router")).toBe(
      403
    )
    expect(await send(method, {}, "router")).toBe(403)
    expect(await send(method, { Origin: "https://app.test" }, "router")).toBe(
      "passed"
    )
  }
)

test("another site cannot POST a photo to /dashboard/api/photos", async () => {
  expect(
    await send(
      "POST",
      { Origin: "https://evil.test" },
      "router",
      "/dashboard/api/photos"
    )
  ).toBe(403)
  expect(
    await send(
      "POST",
      { "Sec-Fetch-Site": "cross-site" },
      "router",
      "/dashboard/api/photos"
    )
  ).toBe(403)
  expect(
    await send(
      "POST",
      { Origin: "https://app.test" },
      "router",
      "/dashboard/api/photos"
    )
  ).toBe("passed")
})

test("any site may link to a page, but not call a server function", async () => {
  const other = { "Sec-Fetch-Site": "cross-site" }
  expect(await send("GET", other, "router")).toBe("passed")
  expect(await send("GET", other, "serverFn")).toBe(403)
})
