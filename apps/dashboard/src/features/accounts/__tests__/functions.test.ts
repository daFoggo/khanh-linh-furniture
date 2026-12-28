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

const saved = vi.hoisted(
  () => () => vi.fn<() => Promise<void>>().mockResolvedValue(undefined)
)
const handlers = vi.hoisted(() => ({
  readAccounts: vi.fn<() => Promise<unknown[]>>().mockResolvedValue([]),
  addAccount: saved(),
  changeAccount: saved(),
  lockAccount: saved(),
  replacePassword: saved(),
}))
vi.mock("../server", () => handlers)

const staff: User = { id: 1, name: "Lan", email: "lan@test.vn", role: "staff" }
const owner: User = { id: 2, name: "Chủ", email: "chu@test.vn", role: "owner" }

const calls: [string, () => Promise<unknown>, ReturnType<typeof vi.fn>][] = [
  ["getAccounts", () => fns.getAccounts(), handlers.readAccounts],
  [
    "createAccount",
    () =>
      fns.createAccount({
        data: {
          name: "Mới",
          email: "moi@test.vn",
          role: "staff",
          password: "a".repeat(12),
        },
      }),
    handlers.addAccount,
  ],
  [
    "updateAccount",
    () =>
      fns.updateAccount({
        data: { id: 1, name: "Lan", role: "staff" },
      }),
    handlers.changeAccount,
  ],
  [
    "setAccountLocked",
    () => fns.setAccountLocked({ data: { id: 1, isLocked: true } }),
    handlers.lockAccount,
  ],
  [
    "resetAccountPassword",
    () =>
      fns.resetAccountPassword({
        data: { id: 1, password: "b".repeat(12) },
      }),
    handlers.replacePassword,
  ],
]

beforeEach(() => {
  for (const spy of Object.values(handlers)) spy.mockClear()
})

const inRequest = <T>(run: () => Promise<T>) =>
  runInServerRequest("https://app.test/dashboard/accounts", run)

test("tests cover every exported account server function", () => {
  expect(calls.map(([name]) => name).toSorted()).toEqual(
    Object.keys(fns).toSorted()
  )
})

test.each(calls)(
  "%s refuses guests and staff, and answers owners",
  async (_name, call, handler) => {
    state.session = null
    await expect(inRequest(call)).rejects.toMatchObject({
      options: { to: "/login" },
    })
    expect(handler).not.toHaveBeenCalled()

    state.session = staff
    await expect(inRequest(call)).rejects.toEqual(
      new ApiError(403, { code: "role_required", fields: ["owner"] })
    )
    expect(handler).not.toHaveBeenCalled()

    state.session = "unavailable"
    await expect(inRequest(call)).rejects.toEqual(new ApiError(503))
    expect(handler).not.toHaveBeenCalled()

    state.session = owner
    await inRequest(call)
    expect(handler).toHaveBeenCalledTimes(1)
  }
)
