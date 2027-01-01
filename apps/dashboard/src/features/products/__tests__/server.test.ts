import type { Db } from "@workspace/db/client"
import type { Product } from "@workspace/db/product"
import { photo } from "@workspace/db/schema"
import { createTestDb } from "@workspace/db/testing"
import type { User } from "@workspace/db/user"
import { createUser } from "@workspace/db/users"
import { beforeAll, expect, test, vi } from "vite-plus/test"

import {
  addProduct,
  bringProductBack,
  changeProduct,
  changeProductPrices,
  hideProduct,
  publishDraftProduct,
  readCategories,
  readOldProduct,
  readProductForEdit,
  readProductHistory,
  readProducts,
} from "../server"

const shared = vi.hoisted<{ db?: Db }>(() => ({}))
vi.mock("@workspace/db/instance", () => ({
  get db() {
    return shared.db
  },
}))
vi.mock("@workspace/core/env", () => ({
  env: { APP_URL: "http://localhost:3000" },
}))
vi.mock("@tanstack/react-start/server", () => ({
  setResponseHeader: () => undefined,
}))

const lan: User = { id: 0, name: "Lan", email: "lan@test.vn", role: "staff" }
let categoryId = 0
const transparentId = "a".repeat(32)
const opaqueId = "b".repeat(32)

beforeAll(async () => {
  const created = await createTestDb()
  shared.db = created.db
  const id = await createUser(created.db, {
    name: "Lan",
    email: "lan@test.vn",
    role: "staff",
    password: "mat khau dai",
  })
  if (id === "email-taken") throw new Error("Lan exists")
  lan.id = id
  const [cat] = await readCategories()
  if (!cat) throw new Error("no category")
  categoryId = cat.id
  await created.admin
    .insert(photo)
    .values([
      { id: transparentId, width: 800, height: 600, transparent: true },
      { id: opaqueId, width: 800, height: 600, transparent: false },
    ])
    .onConflictDoNothing()
})

const makeProduct = (slug: string, name = "Sofa Thử"): Product => ({
  slug,
  name,
  categoryId,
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
      stock: { state: "in-stock" },
    },
  ],
  photos: [],
})

test("product server lifecycle: draft, cutout guard, publish, prices, hide/show, stale, history and restore", async () => {
  const { id } = await addProduct(lan, {
    product: makeProduct("sofa-lan-1", "Sofa Lan"),
    publish: false,
  })
  await expect(
    publishDraftProduct(lan, { id, version: 1 })
  ).rejects.toMatchObject({ status: 422, code: "no_main_photo" })

  const opaque = makeProduct("sofa-lan-1", "Sofa Lan")
  opaque.photos = [
    {
      photoId: opaqueId,
      colour: null,
      role: "main",
      alt: "Ảnh phòng",
      focusX: 50,
      focusY: 50,
      box: null,
    },
  ]
  await changeProduct(lan, { id, version: 1, product: opaque })
  await expect(
    publishDraftProduct(lan, { id, version: 2 })
  ).rejects.toMatchObject({ status: 422, code: "no_cutout_main_photo" })

  const cutout = makeProduct("sofa-lan-1", "Sofa Lan Đẹp")
  cutout.photos = [
    {
      photoId: transparentId,
      colour: null,
      role: "main",
      alt: "Ảnh tách nền",
      focusX: 50,
      focusY: 50,
      box: null,
    },
  ]
  await changeProduct(lan, { id, version: 2, product: cutout, publish: true })
  await changeProductPrices(lan, {
    id,
    version: 3,
    update: { mode: "all", price: 6_500_000 },
  })
  await hideProduct(lan, { id, version: 4, isHidden: true })
  await expect(
    changeProductPrices(lan, {
      id,
      version: 4,
      update: { mode: "all", price: 7_000_000 },
    })
  ).rejects.toMatchObject({ status: 409, code: "stale" })

  await expect(
    bringProductBack(lan, { id, version: 5, from: 1 })
  ).rejects.toMatchObject({ status: 422, code: "no_main_photo" })
  await bringProductBack(lan, { id, version: 5, from: 3 })
  const history = await readProductHistory(id)
  expect(history.map((h) => [h.action, h.by])).toEqual([
    ["restored", "Lan"],
    ["hidden", "Lan"],
    ["saved", "Lan"],
    ["published", "Lan"],
    ["saved", "Lan"],
    ["created", "Lan"],
  ])
  expect((await readOldProduct({ id, version: 3 })).product.name).toBe(
    "Sofa Lan Đẹp"
  )
  const list = await readProducts({
    q: "sofa lan",
    category: "",
    status: "hidden",
    page: 1,
  })
  expect(list.items.map((item) => item.id)).toEqual([id])
  const detail = await readProductForEdit(id)
  expect(detail.code).toBe(`KL-${String(id).padStart(4, "0")}`)
})
