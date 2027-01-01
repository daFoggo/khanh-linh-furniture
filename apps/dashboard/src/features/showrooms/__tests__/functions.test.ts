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
  readShowrooms: vi.fn<() => Promise<unknown[]>>().mockResolvedValue([]),
  readShowroomHistory: vi.fn<() => Promise<unknown[]>>().mockResolvedValue([]),
  readOldShowroom: vi
    .fn<() => Promise<{ name: string; address: string }>>()
    .mockResolvedValue({ name: "Q1", address: "12 Nguyễn Huệ" }),
  addShowroom: vi.fn<() => Promise<void>>().mockResolvedValue(undefined),
  changeShowroom: vi.fn<() => Promise<void>>().mockResolvedValue(undefined),
  hideShowroom: vi.fn<() => Promise<void>>().mockResolvedValue(undefined),
  bringShowroomBack: vi.fn<() => Promise<void>>().mockResolvedValue(undefined),
  changeShowroomPlace: vi
    .fn<() => Promise<void>>()
    .mockResolvedValue(undefined),
}))
vi.mock("../server", () => handlers)

const staff: User = { id: 1, name: "Lan", email: "lan@test.vn", role: "staff" }
const owner: User = { id: 2, name: "Chủ", email: "chu@test.vn", role: "owner" }

const calls: [string, () => Promise<unknown>, ReturnType<typeof vi.fn>][] = [
  ["getShowrooms", () => fns.getShowrooms(), handlers.readShowrooms],
  [
    "getShowroomHistory",
    () => fns.getShowroomHistory({ data: { id: 1 } }),
    handlers.readShowroomHistory,
  ],
  [
    "getOldShowroom",
    () => fns.getOldShowroom({ data: { id: 1, version: 1 } }),
    handlers.readOldShowroom,
  ],
  [
    "createShowroom",
    () =>
      fns.createShowroom({ data: { name: "Q1", address: "12 Nguyễn Huệ" } }),
    handlers.addShowroom,
  ],
  [
    "updateShowroom",
    () =>
      fns.updateShowroom({
        data: { id: 1, version: 1, name: "Q1", address: "12 Nguyễn Huệ" },
      }),
    handlers.changeShowroom,
  ],
  [
    "setShowroomHidden",
    () =>
      fns.setShowroomHidden({ data: { id: 1, version: 1, isHidden: true } }),
    handlers.hideShowroom,
  ],
  [
    "restoreShowroom",
    () => fns.restoreShowroom({ data: { id: 1, version: 2, from: 1 } }),
    handlers.bringShowroomBack,
  ],
  [
    "moveShowroom",
    () => fns.moveShowroom({ data: { id: 1, direction: "up" } }),
    handlers.changeShowroomPlace,
  ],
]

beforeEach(() => {
  for (const spy of Object.values(handlers)) spy.mockClear()
})

const inRequest = <T>(run: () => Promise<T>) =>
  runInServerRequest("https://app.test/dashboard/showrooms", run)

test("tests cover every exported showroom server function", () => {
  expect(calls.map(([name]) => name).toSorted()).toEqual(
    Object.keys(fns).toSorted()
  )
})

test.each(calls)(
  "%s refuses guests, and answers staff and owners",
  async (_name, call, handler) => {
    state.session = null
    await expect(inRequest(call)).rejects.toMatchObject({
      options: { to: "/login" },
    })
    expect(handler).not.toHaveBeenCalled()

    state.session = "unavailable"
    await expect(inRequest(call)).rejects.toEqual(new ApiError(503))
    expect(handler).not.toHaveBeenCalled()

    for (const user of [staff, owner]) {
      handler.mockClear()
      state.session = user
      // oxlint-disable-next-line no-await-in-loop -- each role runs with its own session state
      await inRequest(call)
      expect(handler).toHaveBeenCalledTimes(1)
    }
  }
)
