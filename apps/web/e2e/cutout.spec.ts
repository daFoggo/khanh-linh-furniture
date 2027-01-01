import { randomUUID } from "node:crypto"
import { readFile } from "node:fs/promises"
import { join } from "node:path"
import { deflateSync } from "node:zlib"

import { expect, test } from "@playwright/test"
import { createDb } from "@workspace/db/client"
import { createProduct, listCategories } from "@workspace/db/products"

import { adminUrl, appUrl } from "./helpers/database"
import { openAs } from "./helpers/sign-in"

const db = createDb(appUrl)
const admin = createDb(adminUrl)
const makeTag = () => `t${randomUUID().slice(0, 6)}`

async function cleanupSlugs(slugs: string[]) {
  if (slugs.length === 0) return
  const found = await admin.$client.query<{ id: number }>(
    "select id from product where slug = any($1::text[])",
    [slugs]
  )
  const ids = found.rows.map((row) => row.id)
  if (ids.length === 0) return
  await admin.$client.query(
    "delete from product_photo where product_id = any($1::int[])",
    [ids]
  )
  await admin.$client.query(
    "delete from variant where product_id = any($1::int[])",
    [ids]
  )
  await admin.$client.query(
    "delete from colour where product_id = any($1::int[])",
    [ids]
  )
  await admin.$client.query(
    "delete from size where product_id = any($1::int[])",
    [ids]
  )
  await admin.$client.query(
    "delete from room_product where product_id = any($1::int[])",
    [ids]
  )
  await admin.$client.query(
    "delete from promotion_product where product_id = any($1::int[])",
    [ids]
  )
  await admin.$client.query(
    "delete from revision where entity = 'product' and entity_id = any($1::int[])",
    [ids]
  )
  await admin.$client.query("delete from product where id = any($1::int[])", [
    ids,
  ])
}

function crc32(data: Buffer) {
  let crc = 0xff_ff_ff_ff
  for (const byte of data) {
    crc ^= byte
    for (let bit = 0; bit < 8; bit += 1) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xed_b8_83_20 : 0)
    }
  }
  return (crc ^ 0xff_ff_ff_ff) >>> 0
}

function pngChunk(type: string, payload: Buffer) {
  const head = Buffer.from(type, "ascii")
  const length = Buffer.alloc(4)
  length.writeUInt32BE(payload.length, 0)
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(Buffer.concat([head, payload])), 0)
  return Buffer.concat([length, head, payload, crc])
}

function makeCutoutPng(width = 40, height = 40) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(width, 0)
  ihdr.writeUInt32BE(height, 4)
  ihdr[8] = 8
  ihdr[9] = 6
  const stride = 1 + width * 4
  const raw = Buffer.alloc(stride * height)
  for (let y = 0; y < height; y += 1) {
    raw[y * stride] = 0
    if (y >= 8 && y < height - 6) {
      for (let x = 6; x < width - 6; x += 1) {
        const px = y * stride + 1 + x * 4
        raw[px] = 170
        raw[px + 1] = 110
        raw[px + 2] = 64
        raw[px + 3] = 255
      }
    }
  }
  return Buffer.concat([
    signature,
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", deflateSync(raw)),
    pngChunk("IEND", Buffer.alloc(0)),
  ])
}

function makeOpaquePng(width = 40, height = 40) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(width, 0)
  ihdr.writeUInt32BE(height, 4)
  ihdr[8] = 8
  ihdr[9] = 2
  const stride = 1 + width * 3
  const raw = Buffer.alloc(stride * height)
  for (let y = 0; y < height; y += 1) {
    raw[y * stride] = 0
    for (let x = 0; x < width; x += 1) {
      const px = y * stride + 1 + x * 3
      raw[px] = 120
      raw[px + 1] = 90
      raw[px + 2] = 60
    }
  }
  return Buffer.concat([
    signature,
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", deflateSync(raw)),
    pngChunk("IEND", Buffer.alloc(0)),
  ])
}

test("unauthenticated POST /dashboard/api/photo-cutout returns 401", async ({
  request,
}) => {
  const response = await request.post("/dashboard/api/photo-cutout", {
    headers: {
      Origin: new URL(
        process.env.E2E_PORT
          ? `http://localhost:${process.env.E2E_PORT}`
          : "http://localhost:4173"
      ).origin,
    },
    data: {
      photoId: "a".repeat(32),
      crop: { x: 50, y: 50, width: 900, height: 900 },
    },
  })
  expect(response.status()).toBe(401)
})

test("crop, cutout preview, redo, cancel, apply and publish render Cutout on storefront", async ({
  page,
}) => {
  const tag = makeTag()
  const slug = `ke-tach-nen-${tag}`
  const name = `Kệ Tách Nền ${tag}`
  const createdSlugs = [slug]

  try {
    const categories = await listCategories(db)
    const tuCategory = categories.find((c) => c.slug === "tu") ?? categories[0]
    expect(tuCategory).toBeDefined()

    const roomPhotoPath = join(
      process.cwd(),
      "../../prototype/design/img/sp/ghe-canh-p0-1600.webp"
    )
    const roomBuffer = await readFile(roomPhotoPath)

    await openAs(page, "lan", "/dashboard/products/new")
    await page.getByLabel("Tên món").fill(name)
    await page.getByLabel("Đường dẫn (slug)").fill(slug)
    await page.getByLabel("Chất liệu").fill("Gỗ sồi")
    await page.getByLabel("Mô tả").fill("Mẫu kiểm thử tách nền tự động")
    await page.getByRole("combobox", { name: "Loại hàng" }).click()
    await page.getByRole("option", { name: tuCategory?.name ?? "Tủ" }).click()

    await page.getByLabel("Tải ảnh lên").setInputFiles({
      name: `phong-${tag}.webp`,
      mimeType: "image/webp",
      buffer: roomBuffer,
    })
    await expect(page.getByRole("button", { name: "Tách nền" })).toBeVisible()
    await expect(
      page.getByText("Chụp riêng một món, nền trống, thấy đủ chân.")
    ).toBeVisible()

    await page.getByRole("button", { name: "Tách nền" }).click()
    const dialog = page.getByRole("dialog", { name: "Tách nền ảnh sản phẩm" })
    await expect(dialog).toBeVisible()
    const cropGroup = dialog.getByRole("group", { name: /Khung cắt món đồ/ })
    await expect(cropGroup).toBeVisible()
    const beforeStyle = await cropGroup.getAttribute("style")
    await cropGroup.focus()
    await page.keyboard.press("ArrowRight")
    await page.keyboard.press("Shift+ArrowDown")
    const afterStyle = await cropGroup.getAttribute("style")
    expect(afterStyle).not.toBe(beforeStyle)

    await dialog.getByRole("button", { name: "Tách nền" }).click()
    await expect(
      dialog.getByText(/Xem trước trên nền thật của web/)
    ).toBeVisible()
    await expect(
      dialog.locator('[data-slot="product-tile-media"] [data-slot="cutout"]')
    ).toBeVisible()

    await dialog.getByRole("button", { name: "Làm lại" }).click()
    await expect(cropGroup).toBeVisible()
    expect(await cropGroup.getAttribute("style")).toBe(afterStyle)

    await dialog.getByRole("button", { name: "Tách nền" }).click()
    await expect(
      dialog.getByRole("button", { name: "Dùng ảnh này" })
    ).toBeVisible()
    await dialog.getByRole("button", { name: "Hủy" }).click()
    await page.getByRole("button", { name: "Bỏ", exact: true }).click()
    await expect(dialog).toBeHidden()
    await expect(page.getByText("Đã tách nền")).toBeHidden()

    await page.getByRole("button", { name: "Tách nền" }).click()
    await expect(dialog).toBeVisible()
    await dialog.getByRole("button", { name: "Tách nền" }).click()
    await dialog.getByRole("button", { name: "Dùng ảnh này" }).click()
    await expect(dialog).toBeHidden()
    await expect(page.getByText("Đã tách nền")).toBeVisible()

    await page.getByRole("button", { name: "Đăng lên web" }).click()
    await expect(page).toHaveURL(/\/dashboard\/products\/\d+/)

    await page.goto(`/san-pham/${slug}`)
    await expect(page.getByRole("heading", { name })).toBeVisible()
    await expect(page.locator('[data-slot="cutout"]').first()).toBeVisible()

    await page.goto("/danh-muc/tu")
    const card = page.locator('[data-slot="product-tile"]', { hasText: name })
    await expect(card).toBeVisible()
    await expect(card.locator('[data-slot="cutout"]')).toBeVisible()
  } finally {
    await cleanupSlugs(createdSlugs)
  }
})

test("pre-cutout PNG upload auto-computes box and drawer rejects opaque replacement", async ({
  page,
}) => {
  const tag = makeTag()
  const slug = `ke-png-${tag}`
  const name = `Kệ PNG Sẵn ${tag}`
  const createdSlugs = [slug]

  try {
    const categories = await listCategories(db)
    const tuCategory = categories.find((c) => c.slug === "tu") ?? categories[0]
    if (!tuCategory) throw new Error("missing tu category")

    const opaqueSeed = await createProduct(
      db,
      {
        slug,
        name,
        categoryId: tuCategory.id,
        material: "Gỗ sồi",
        description: "Test tải PNG tách sẵn",
        specs: [],
        customSize: false,
        bestSeller: false,
        wide: false,
        hanging: false,
        tileScale: 85,
        colours: [],
        sizes: [{ name: "Tiêu chuẩn", width: 100, depth: 50, height: 80 }],
        variants: [
          {
            colour: null,
            size: "Tiêu chuẩn",
            price: 3_000_000,
            stock: { state: "in-stock" },
          },
        ],
        photos: [],
      },
      { userId: null, publish: false }
    )
    if (typeof opaqueSeed === "string") throw new Error(opaqueSeed)

    await openAs(page, "lan", `/dashboard/products/${opaqueSeed}`)

    await page.getByLabel("Tải ảnh lên").setInputFiles({
      name: `cutout-${tag}.png`,
      mimeType: "image/png",
      buffer: makeCutoutPng(60, 60),
    })
    await expect(page.getByText("Đã tách nền")).toBeVisible()

    await page.getByRole("button", { name: "Tách nền" }).click()
    const dialog = page.getByRole("dialog", { name: "Tách nền ảnh sản phẩm" })
    await expect(dialog).toBeVisible()
    await dialog.getByLabel("Tải PNG tách sẵn").setInputFiles({
      name: `opaque-${tag}.png`,
      mimeType: "image/png",
      buffer: makeOpaquePng(40, 40),
    })
    await expect(
      dialog.getByText(/không có nền trong suốt hợp lệ/)
    ).toBeVisible()

    await dialog.getByLabel("Tải PNG tách sẵn").setInputFiles({
      name: `cutout-2-${tag}.png`,
      mimeType: "image/png",
      buffer: makeCutoutPng(50, 50),
    })
    await expect(
      dialog.getByRole("button", { name: "Dùng ảnh này" })
    ).toBeVisible()
    await dialog.getByLabel("Tải PNG tách sẵn").setInputFiles({
      name: `opaque-step2-${tag}.png`,
      mimeType: "image/png",
      buffer: makeOpaquePng(40, 40),
    })
    await expect(
      dialog.getByText(/không có nền trong suốt hợp lệ/)
    ).toBeVisible()
    await expect(
      dialog.locator('[data-slot="product-tile-media"] [data-slot="cutout"]')
    ).toBeVisible()
    await dialog.getByRole("button", { name: "Dùng ảnh này" }).click()
    await expect(dialog).toBeHidden()

    await page.getByRole("button", { name: "Đăng lên web" }).click()
    await expect(page.getByText("Đã đăng món lên web")).toBeVisible()
  } finally {
    await cleanupSlugs(createdSlugs)
  }
})
