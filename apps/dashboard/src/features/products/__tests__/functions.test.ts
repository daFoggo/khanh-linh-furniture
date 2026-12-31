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
  readProducts: vi.fn<() => Promise<unknown>>().mockResolvedValue({
    total: 0,
    page: 1,
    pageSize: 24,
    items: [],
  }),
  readCategories: vi.fn<() => Promise<unknown[]>>().mockResolvedValue([]),
  readProductForEdit: vi.fn<() => Promise<unknown>>().mockResolvedValue({}),
  readProductHistory: vi.fn<() => Promise<unknown[]>>().mockResolvedValue([]),
  readOldProduct: vi.fn<() => Promise<unknown>>().mockResolvedValue({}),
  addProduct: vi.fn<() => Promise<{ id: number }>>().mockResolvedValue({
    id: 1,
  }),
  changeProduct: vi
    .fn<() => Promise<{ version: number }>>()
    .mockResolvedValue({ version: 2 }),
  publishDraftProduct: vi
    .fn<() => Promise<{ version: number }>>()
    .mockResolvedValue({ version: 2 }),
  hideProduct: vi.fn<() => Promise<void>>().mockResolvedValue(undefined),
  changeProductPrices: vi
    .fn<() => Promise<{ version: number }>>()
    .mockResolvedValue({ version: 2 }),
  bringProductBack: vi
    .fn<() => Promise<{ version: number }>>()
    .mockResolvedValue({ version: 3 }),
}))
vi.mock("../server", () => handlers)

const staff: User = { id: 1, name: "Lan", email: "lan@test.vn", role: "staff" }
const owner: User = { id: 2, name: "Chủ", email: "chu@test.vn", role: "owner" }

const validProduct = {
  slug: "sofa-thu",
  name: "Sofa Thử",
  categoryId: 1,
  material: "Vải bố",
  description: "",
  specs: [],
  customSize: false,
  bestSeller: false,
  wide: false,
  hanging: false,
  tileScale: 90,
  colours: [],
  sizes: [{ name: "Tiêu chuẩn", width: 160, depth: 80, height: 75 }],
  variants: [
    {
      colour: null,
      size: "Tiêu chuẩn",
      price: 5_000_000,
      stock: { state: "in-stock" as const },
    },
  ],
  photos: [],
}

const calls: [string, () => Promise<unknown>, ReturnType<typeof vi.fn>][] = [
  [
    "getProducts",
    () =>
      fns.getProducts({
        data: { q: "", category: "", status: "all", page: 1 },
      }),
    handlers.readProducts,
  ],
  [
    "getProductCategories",
    () => fns.getProductCategories(),
    handlers.readCategories,
  ],
  [
    "getProduct",
    () => fns.getProduct({ data: { id: 1 } }),
    handlers.readProductForEdit,
  ],
  [
    "getProductHistory",
    () => fns.getProductHistory({ data: { id: 1 } }),
    handlers.readProductHistory,
  ],
  [
    "getOldProduct",
    () => fns.getOldProduct({ data: { id: 1, version: 1 } }),
    handlers.readOldProduct,
  ],
  [
    "createProduct",
    () =>
      fns.createProduct({ data: { product: validProduct, publish: false } }),
    handlers.addProduct,
  ],
  [
    "updateProduct",
    () =>
      fns.updateProduct({
        data: { id: 1, version: 1, product: validProduct },
      }),
    handlers.changeProduct,
  ],
  [
    "publishProduct",
    () => fns.publishProduct({ data: { id: 1, version: 1 } }),
    handlers.publishDraftProduct,
  ],
  [
    "setProductHidden",
    () => fns.setProductHidden({ data: { id: 1, version: 1, isHidden: true } }),
    handlers.hideProduct,
  ],
  [
    "updateProductPrices",
    () =>
      fns.updateProductPrices({
        data: {
          id: 1,
          version: 1,
          update: { mode: "all", price: 6_000_000 },
        },
      }),
    handlers.changeProductPrices,
  ],
  [
    "restoreProduct",
    () => fns.restoreProduct({ data: { id: 1, version: 2, from: 1 } }),
    handlers.bringProductBack,
  ],
]

beforeEach(() => {
  for (const spy of Object.values(handlers)) spy.mockClear()
})

const inRequest = <T>(run: () => Promise<T>) =>
  runInServerRequest("https://app.test/dashboard/products", run)

test("tests cover every exported product server function", () => {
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
