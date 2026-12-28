import { ApiError } from "@workspace/core/errors/api-error"
import type { User } from "@workspace/db/user"
import { beforeEach, expect, test, vi } from "vite-plus/test"

import {
  runInServerRequest,
  withServerFnExecution,
} from "@/lib/__tests__/server-fn"
import * as fns from "../functions"

vi.mock("@tanstack/react-start", async (load) =>
  withServerFnExecution(await load<{ createServerFn: unknown }>())
)

const state = vi.hoisted<{ session: User | "unavailable" | null }>(() => ({
  session: null,
}))
vi.mock("@workspace/auth/instance", () => ({
  auth: {
    load: () => Promise.resolve(state.session),
    hasEnded: () => false,
    clearEnded: () => undefined,
  },
}))
vi.mock("@workspace/core/env", () => ({ env: {} }))

const handlers = vi.hoisted(() => ({
  changeOwnPassword: vi.fn<() => Promise<void>>().mockResolvedValue(undefined),
}))
vi.mock("../server", () => handlers)

const staff: User = { id: 1, name: "Lan", email: "lan@test.vn", role: "staff" }
const owner: User = { id: 2, name: "Chủ", email: "chu@test.vn", role: "owner" }

beforeEach(() => {
  handlers.changeOwnPassword.mockClear()
})

const inRequest = <T>(run: () => Promise<T>) =>
  runInServerRequest("https://app.test/dashboard/password", run)

test("tests cover every exported password server function", () => {
  expect(["changePassword"]).toEqual(Object.keys(fns).toSorted())
})

const callPasswordChange = () =>
  fns.changePassword({
    data: { current: "mat khau cu", next: "mat khau moi" },
  })

test("changePassword refuses guests, and answers staff and owners", async () => {
  state.session = null
  await expect(inRequest(callPasswordChange)).rejects.toMatchObject({
    options: { to: "/login" },
  })
  expect(handlers.changeOwnPassword).not.toHaveBeenCalled()

  state.session = "unavailable"
  await expect(inRequest(callPasswordChange)).rejects.toEqual(new ApiError(503))
  expect(handlers.changeOwnPassword).not.toHaveBeenCalled()

  for (const user of [staff, owner]) {
    handlers.changeOwnPassword.mockClear()
    state.session = user
    // oxlint-disable-next-line no-await-in-loop -- each role runs with its own session state
    await inRequest(callPasswordChange)
    expect(handlers.changeOwnPassword).toHaveBeenCalledWith(user, {
      current: "mat khau cu",
      next: "mat khau moi",
    })
  }
})
