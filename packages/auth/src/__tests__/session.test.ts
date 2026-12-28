import { expect, test, vi } from "vite-plus/test"
import { ApiError } from "@workspace/core/errors/api-error"
import { currentRequest } from "@workspace/core/request/log"
import type { Role, User } from "@workspace/db/user"

import {
  optionalUser,
  requireOwner,
  requireStaff,
  staffRoute,
} from "../session"

const hasEnded = vi.hoisted(() => vi.fn<() => boolean>(() => false))
const clearEnded = vi.hoisted(() => vi.fn<() => void>())
vi.mock("../instance.server", () => ({ auth: { hasEnded, clearEnded } }))
const setResponseHeader = vi.hoisted(() =>
  vi.fn<(name: string, value: string) => void>()
)
vi.mock("@tanstack/react-start/server", async (load) => ({
  ...(await load<object>()),
  setResponseHeader,
}))
vi.mock("@workspace/core/env", () => ({ env: {} }))

const answer = (role: Role) => {
  const user: User = { id: 1, name: "Lan", email: "lan@test.vn", role }
  return requireOwner.options.server?.({
    // @ts-expect-error -- Start's own result type is internal
    next: () => "passed",
    context: { session: user, user },
  })
}

test("only an owner passes the owner's guard", async () => {
  await expect(answer("owner")).resolves.toBe("passed")
  await expect(answer("staff")).rejects.toEqual(
    new ApiError(403, { code: "role_required", fields: ["owner"] })
  )
})

test("answers 503, not a sign-in, while sessions cannot be read", async () => {
  const result = requireStaff.options.server?.({
    // @ts-expect-error -- Start's own result type is internal
    next: () => "passed",
    // @ts-expect-error -- the type after this middleware has a session
    context: { session: "unavailable" },
  })
  await expect(result).rejects.toEqual(new ApiError(503))
})

test.each([
  [{ "X-Return-To": "/vi/projects?page=2" }, "/vi/projects?page=2"],
  [{ "X-Return-To": "//evil.test" }, "/"],
  [{ "X-Return-To": "https://evil.test" }, "/"],
  [{ Accept: "text/html" }, "/projects?page=2"],
  [{}, undefined],
])("a guest who sent %j comes back to %s", async (headers, path) => {
  clearEnded.mockReset()
  const request = new Request("https://app.test/projects?page=2", {
    headers: new Headers(Object.entries(headers)),
  })
  const result = currentRequest.run({ id: "one", request }, () =>
    requireStaff.options.server?.({
      // @ts-expect-error -- Start's own result type is internal
      next: () => "passed",
      // @ts-expect-error -- the type after this middleware has a session
      context: { session: null },
    })
  )
  await expect(result).rejects.toMatchObject({
    options: { to: "/login", search: { redirect: path } },
  })
  expect(clearEnded).toHaveBeenCalledTimes(1)
})

function callFrom(headers: HeadersInit) {
  setResponseHeader.mockReset()
  const request = new Request("https://app.test/_serverFn/a", { headers })
  const user: User = {
    id: 1,
    name: "Hồng",
    email: "hong@test.vn",
    role: "staff",
  }
  return currentRequest.run({ id: "one", request }, async () => {
    const result: unknown = await optionalUser.options.server?.({
      // @ts-expect-error -- Start's own result type is internal
      next: () => "passed",
      context: { session: user },
    })
    return result
  })
}

test.each([[{}], [{ "X-Shown-User": "1" }]])(
  "answers a page that sent %j",
  async (headers) => {
    await expect(callFrom(headers)).resolves.toBe("passed")
    expect(setResponseHeader).not.toHaveBeenCalled()
  }
)

test.each(["2", ""])("refuses a page that shows user '%s'", async (shown) => {
  await expect(callFrom({ "X-Shown-User": shown })).rejects.toEqual(
    new ApiError(409, { code: "other_user" })
  )
  expect(setResponseHeader).toHaveBeenCalledWith("X-Other-User", "1")
})

test.each(["staff", "owner"] as const)(
  "staffRoute lets %s pass with their user",
  async (role) => {
    const user: User = { id: 1, name: "Lan", email: "lan@test.vn", role }
    const next = vi.fn<(options?: { context?: { user: User } }) => unknown>(
      (options) => options?.context
    )
    const result: unknown = await staffRoute.options.server?.({
      // @ts-expect-error -- Start's own result type is internal
      next,
      context: { session: user },
    })
    expect(result).toEqual({ user })
  }
)

test("staffRoute answers 401 JSON for a guest without calling next or reading the body", async () => {
  let bodyRead = false
  const body = new ReadableStream<Uint8Array>(
    {
      pull(controller) {
        bodyRead = true
        controller.enqueue(new Uint8Array([1]))
        controller.close()
      },
    },
    { highWaterMark: 0 }
  )
  clearEnded.mockReset()
  const next = vi.fn<() => unknown>()
  const init: RequestInit & { duplex: "half" } = {
    method: "POST",
    body,
    duplex: "half",
  }
  const request = new Request("https://app.test/dashboard/api/photos", init)
  const response: unknown = await staffRoute.options.server?.({
    // @ts-expect-error -- Start's own result type is internal
    next,
    request,
    context: { session: null },
  })
  expect(next).not.toHaveBeenCalled()
  expect(clearEnded).not.toHaveBeenCalled()
  expect(request.bodyUsed).toBe(false)
  expect(bodyRead).toBe(false)
  if (!(response instanceof Response)) throw new Error("expected a Response")
  expect(response.status).toBe(401)
  expect(response.headers.get("Cache-Control")).toBe("private, no-store")
  expect(await response.json()).toEqual({ code: "signed_out" })
})

test("staffRoute answers 503 JSON when sessions cannot be read", async () => {
  const next = vi.fn<() => unknown>()
  const response: unknown = await staffRoute.options.server?.({
    // @ts-expect-error -- Start's own result type is internal
    next,
    context: { session: "unavailable" },
  })
  expect(next).not.toHaveBeenCalled()
  if (!(response instanceof Response)) throw new Error("expected a Response")
  expect(response.status).toBe(503)
  expect(response.headers.get("Cache-Control")).toBe("private, no-store")
  expect(await response.json()).toEqual({ code: "unavailable" })
})
