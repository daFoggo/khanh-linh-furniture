import { expect, test, vi } from "vite-plus/test"

import { createAppStart } from "../start"

vi.mock("../instance.server", () => ({ auth: {} }))
vi.mock("@workspace/core/env", () => ({ env: {} }))

async function send(
  method: string,
  headers: Record<string, string>,
  handlerType: "serverFn" | "router"
) {
  const { requestMiddleware } = await createAppStart(
    () => "https://app.test"
  ).getOptions()
  const result: unknown = await requestMiddleware?.[1]?.options.server?.({
    // @ts-expect-error -- Start's own result type is internal
    next: async () => "passed",
    handlerType,
    request: new Request("https://app.test/api/x", { method, headers }),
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

test("any site may link to a page, but not call a server function", async () => {
  const other = { "Sec-Fetch-Site": "cross-site" }
  expect(await send("GET", other, "router")).toBe("passed")
  expect(await send("GET", other, "serverFn")).toBe(403)
})
