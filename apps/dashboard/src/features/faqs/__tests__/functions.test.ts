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
  readFaqs: vi.fn<() => Promise<unknown[]>>().mockResolvedValue([]),
  readFaqHistory: vi.fn<() => Promise<unknown[]>>().mockResolvedValue([]),
  readOldFaq: vi
    .fn<() => Promise<{ question: string; answer: string }>>()
    .mockResolvedValue({ question: "Hỏi?", answer: "Đáp." }),
  addFaq: vi.fn<() => Promise<void>>().mockResolvedValue(undefined),
  changeFaq: vi.fn<() => Promise<void>>().mockResolvedValue(undefined),
  hideFaq: vi.fn<() => Promise<void>>().mockResolvedValue(undefined),
  bringFaqBack: vi.fn<() => Promise<void>>().mockResolvedValue(undefined),
  changePlace: vi.fn<() => Promise<void>>().mockResolvedValue(undefined),
}))
vi.mock("../server", () => handlers)

const staff: User = { id: 1, name: "Lan", email: "lan@test.vn", role: "staff" }
const owner: User = { id: 2, name: "Chủ", email: "chu@test.vn", role: "owner" }

const calls: [string, () => Promise<unknown>, ReturnType<typeof vi.fn>][] = [
  ["getFaqs", () => fns.getFaqs(), handlers.readFaqs],
  [
    "getFaqHistory",
    () => fns.getFaqHistory({ data: { id: 1 } }),
    handlers.readFaqHistory,
  ],
  [
    "getOldFaq",
    () => fns.getOldFaq({ data: { id: 1, version: 1 } }),
    handlers.readOldFaq,
  ],
  [
    "createFaq",
    () => fns.createFaq({ data: { question: "Hỏi?", answer: "Đáp." } }),
    handlers.addFaq,
  ],
  [
    "updateFaq",
    () =>
      fns.updateFaq({
        data: { id: 1, version: 1, question: "Hỏi?", answer: "Đáp." },
      }),
    handlers.changeFaq,
  ],
  [
    "setFaqHidden",
    () => fns.setFaqHidden({ data: { id: 1, version: 1, isHidden: true } }),
    handlers.hideFaq,
  ],
  [
    "restoreFaq",
    () => fns.restoreFaq({ data: { id: 1, version: 2, from: 1 } }),
    handlers.bringFaqBack,
  ],
  [
    "moveFaq",
    () => fns.moveFaq({ data: { id: 1, direction: "up" } }),
    handlers.changePlace,
  ],
]

beforeEach(() => {
  for (const spy of Object.values(handlers)) spy.mockClear()
})

const inRequest = <T>(run: () => Promise<T>) =>
  runInServerRequest("https://app.test/dashboard/faqs", run)

test("tests cover every exported faq server function", () => {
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
