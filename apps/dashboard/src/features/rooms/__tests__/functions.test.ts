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

const sample = {
  slug: "phong-khach",
  name: "Phòng khách",
  photoId: "a".repeat(32),
  alt: "Ảnh phòng khách",
  focusX: 50,
  focusY: 50,
  products: [],
}

const handlers = vi.hoisted(() => ({
  readRooms: vi.fn<() => Promise<unknown[]>>().mockResolvedValue([]),
  readRoomProducts: vi.fn<() => Promise<unknown[]>>().mockResolvedValue([]),
  readRoomHistory: vi.fn<() => Promise<unknown[]>>().mockResolvedValue([]),
  readOldRoom: vi.fn<() => Promise<unknown>>().mockResolvedValue({
    room: {
      slug: "phong-khach",
      name: "Phòng khách",
      photoId: "a".repeat(32),
      alt: "Ảnh phòng khách",
      focusX: 50,
      focusY: 50,
      products: [],
    },
    photo: null,
  }),
  addRoom: vi.fn<() => Promise<void>>().mockResolvedValue(undefined),
  changeRoom: vi.fn<() => Promise<void>>().mockResolvedValue(undefined),
  hideRoom: vi.fn<() => Promise<void>>().mockResolvedValue(undefined),
  bringRoomBack: vi.fn<() => Promise<void>>().mockResolvedValue(undefined),
  changeRoomPlace: vi.fn<() => Promise<void>>().mockResolvedValue(undefined),
}))
vi.mock("../server", () => handlers)

const staff: User = { id: 1, name: "Lan", email: "lan@test.vn", role: "staff" }
const owner: User = { id: 2, name: "Chủ", email: "chu@test.vn", role: "owner" }

const calls: [string, () => Promise<unknown>, ReturnType<typeof vi.fn>][] = [
  ["getRooms", () => fns.getRooms(), handlers.readRooms],
  ["getRoomProducts", () => fns.getRoomProducts(), handlers.readRoomProducts],
  [
    "getRoomHistory",
    () => fns.getRoomHistory({ data: { id: 1 } }),
    handlers.readRoomHistory,
  ],
  [
    "getOldRoom",
    () => fns.getOldRoom({ data: { id: 1, version: 1 } }),
    handlers.readOldRoom,
  ],
  ["createRoom", () => fns.createRoom({ data: sample }), handlers.addRoom],
  [
    "updateRoom",
    () => fns.updateRoom({ data: { id: 1, version: 1, ...sample } }),
    handlers.changeRoom,
  ],
  [
    "setRoomHidden",
    () => fns.setRoomHidden({ data: { id: 1, version: 1, isHidden: true } }),
    handlers.hideRoom,
  ],
  [
    "restoreRoom",
    () => fns.restoreRoom({ data: { id: 1, version: 2, from: 1 } }),
    handlers.bringRoomBack,
  ],
  [
    "moveRoom",
    () => fns.moveRoom({ data: { id: 1, direction: "up" } }),
    handlers.changeRoomPlace,
  ],
]

beforeEach(() => {
  for (const spy of Object.values(handlers)) spy.mockClear()
})

const inRequest = <T>(run: () => Promise<T>) =>
  runInServerRequest("https://app.test/dashboard/rooms", run)

test("tests cover every exported room server function", () => {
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
