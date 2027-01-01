import { ApiError } from "@workspace/core/errors/api-error"
import type { Settings } from "@workspace/db/settings"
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

const policy: Settings["policy"] = {
  depositPercent: 30,
  freeShippingFrom: 10_000_000,
  shippingFee: 300_000,
  cityDays: [2, 4],
  farDays: [5, 8],
  cutoffHour: 15,
  holidays: ["1/1"],
  frameWarrantyMonths: 24,
  otherWarrantyMonths: 12,
  returnDays: 7,
  opensAt: "8:30",
  closesAt: "20:00",
}

const seller = {
  name: "Khánh Linh",
  address: "12 Nguyễn Huệ",
  taxCode: "0123456789",
  phone: "0900000000",
  email: "chao@example.test",
  zalo: "0900000000",
}

const legal = {
  privacy: "Riêng tư.",
  complaints: "Khiếu nại.",
}

const handlers = vi.hoisted(() => ({
  readAdminSettings: vi
    .fn<() => Promise<unknown>>()
    .mockResolvedValue({ unusable: [] }),
  readSettingHistoryByKey: vi
    .fn<() => Promise<unknown[]>>()
    .mockResolvedValue([]),
  readOldSettingByKey: vi.fn<() => Promise<unknown>>().mockResolvedValue({}),
  changePolicySetting: vi
    .fn<() => Promise<void>>()
    .mockResolvedValue(undefined),
  changeSellerSetting: vi
    .fn<() => Promise<void>>()
    .mockResolvedValue(undefined),
  changeLegalSetting: vi.fn<() => Promise<void>>().mockResolvedValue(undefined),
  bringSettingBack: vi.fn<() => Promise<void>>().mockResolvedValue(undefined),
}))
vi.mock("../server", () => handlers)

const staff: User = { id: 1, name: "Lan", email: "lan@test.vn", role: "staff" }
const owner: User = { id: 2, name: "Chủ", email: "chu@test.vn", role: "owner" }

const calls: [string, () => Promise<unknown>, ReturnType<typeof vi.fn>][] = [
  ["getSettings", () => fns.getSettings(), handlers.readAdminSettings],
  [
    "getSettingHistory",
    () => fns.getSettingHistory({ data: { key: "policy" } }),
    handlers.readSettingHistoryByKey,
  ],
  [
    "getOldSetting",
    () => fns.getOldSetting({ data: { key: "policy", version: 1 } }),
    handlers.readOldSettingByKey,
  ],
  [
    "updatePolicySetting",
    () => fns.updatePolicySetting({ data: { version: 1, value: policy } }),
    handlers.changePolicySetting,
  ],
  [
    "updateSellerSetting",
    () => fns.updateSellerSetting({ data: { version: 1, value: seller } }),
    handlers.changeSellerSetting,
  ],
  [
    "updateLegalSetting",
    () => fns.updateLegalSetting({ data: { version: 1, value: legal } }),
    handlers.changeLegalSetting,
  ],
  [
    "restoreSetting",
    () => fns.restoreSetting({ data: { key: "policy", version: 2, from: 1 } }),
    handlers.bringSettingBack,
  ],
]

beforeEach(() => {
  for (const spy of Object.values(handlers)) spy.mockClear()
})

const inRequest = <T>(run: () => Promise<T>) =>
  runInServerRequest("https://app.test/dashboard/settings", run)

test("tests cover every exported settings server function", () => {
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
