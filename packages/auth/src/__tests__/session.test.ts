import { expect, test, vi } from "vite-plus/test"
import { ApiError } from "@workspace/core/errors/api-error"
import { currentRequest } from "@workspace/core/request/log"
import type { Role, User } from "@workspace/db/user"

import { optionalUser, requireOwner, requireStaff } from "../session"

const hasEnded = vi.hoisted(() => vi.fn<() => boolean>(() => false))
vi.mock("../instance.server", () => ({ auth: { hasEnded } }))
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
