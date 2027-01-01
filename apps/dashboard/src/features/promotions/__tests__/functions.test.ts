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
  readPromotions: vi.fn<() => Promise<unknown[]>>().mockResolvedValue([]),
  readPromotionProducts: vi
    .fn<() => Promise<unknown[]>>()
    .mockResolvedValue([]),
  readPromotionHistory: vi.fn<() => Promise<unknown[]>>().mockResolvedValue([]),
  readOldPromotion: vi.fn<() => Promise<unknown>>().mockResolvedValue({
    name: "Tết",
    percent: 10,
    startsOn: "2027-01-01",
    endsOn: "2027-01-10",
    productIds: [],
  }),
  addPromotion: vi.fn<() => Promise<void>>().mockResolvedValue(undefined),
  changePromotion: vi.fn<() => Promise<void>>().mockResolvedValue(undefined),
  hidePromotion: vi.fn<() => Promise<void>>().mockResolvedValue(undefined),
  bringPromotionBack: vi.fn<() => Promise<void>>().mockResolvedValue(undefined),
}))
vi.mock("../server", () => handlers)

const staff: User = { id: 1, name: "Lan", email: "lan@test.vn", role: "staff" }
const owner: User = { id: 2, name: "Chủ", email: "chu@test.vn", role: "owner" }

const sample = {
  name: "Tết",
  percent: 15,
  startsOn: "2027-01-01",
  endsOn: "2027-01-10",
  productIds: [1],
}

const calls: [string, () => Promise<unknown>, ReturnType<typeof vi.fn>][] = [
  ["getPromotions", () => fns.getPromotions(), handlers.readPromotions],
  [
    "getPromotionProducts",
    () => fns.getPromotionProducts(),
    handlers.readPromotionProducts,
  ],
  [
    "getPromotionHistory",
    () => fns.getPromotionHistory({ data: { id: 1 } }),
    handlers.readPromotionHistory,
  ],
  [
    "getOldPromotion",
    () => fns.getOldPromotion({ data: { id: 1, version: 1 } }),
    handlers.readOldPromotion,
  ],
  [
    "createPromotion",
    () => fns.createPromotion({ data: sample }),
    handlers.addPromotion,
  ],
  [
    "updatePromotion",
    () => fns.updatePromotion({ data: { id: 1, version: 1, ...sample } }),
    handlers.changePromotion,
  ],
  [
    "setPromotionHidden",
    () =>
      fns.setPromotionHidden({ data: { id: 1, version: 1, isHidden: true } }),
    handlers.hidePromotion,
  ],
  [
    "restorePromotion",
    () => fns.restorePromotion({ data: { id: 1, version: 2, from: 1 } }),
    handlers.bringPromotionBack,
  ],
]

beforeEach(() => {
  for (const spy of Object.values(handlers)) spy.mockClear()
})

const inRequest = <T>(run: () => Promise<T>) =>
  runInServerRequest("https://app.test/dashboard/promotions", run)

test("tests cover every exported promotion server function", () => {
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
