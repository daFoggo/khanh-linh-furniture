import { randomUUID } from "node:crypto"
import { deflateSync } from "node:zlib"

import { expect, test } from "@playwright/test"
import { createDb } from "@workspace/db/client"
import { createProduct, listCategories } from "@workspace/db/products"
import { photo } from "@workspace/db/schema"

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

function makeTransparentPng(r: number, g: number, b: number, a = 128) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(2, 0)
  ihdr.writeUInt32BE(2, 4)
  ihdr[8] = 8
  ihdr[9] = 6
  const row = Buffer.from([0, r, g, b, a, r, g, b, 255])
  const raw = Buffer.concat([row, row])
  return Buffer.concat([
    signature,
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", deflateSync(raw)),
    pngChunk("IEND", Buffer.alloc(0)),
  ])
}

function makeOpaquePng(r: number, g: number, b: number) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(2, 0)
  ihdr.writeUInt32BE(2, 4)
  ihdr[8] = 8
  ihdr[9] = 2
  const row = Buffer.from([0, r, g, b, r, g, b])
  const raw = Buffer.concat([row, row])
  return Buffer.concat([
    signature,
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", deflateSync(raw)),
    pngChunk("IEND", Buffer.alloc(0)),
  ])
}

function makeFakeHeic() {
  const bytes = Buffer.alloc(24)
  bytes.writeUInt32BE(24, 0)
  bytes.write("ftypheic", 4, "ascii")
  bytes.write("heic", 16, "ascii")
  return bytes
}

async function seedPhoto(id: string, transparent: boolean) {
  await admin
    .insert(photo)
    .values({ id, width: 800, height: 600, transparent })
    .onConflictDoNothing()
}

async function seedProduct(options: {
  name: string
  slug: string
  publish?: boolean
  multiPrice?: boolean
}) {
  const categories = await listCategories(db)
  const cat = categories.find((c) => c.slug === "tu")
  if (!cat) throw new Error("no tu category")
  const photoId = "e".repeat(32)
  await seedPhoto(photoId, true)
  const id = await createProduct(
    db,
    {
      slug: options.slug,
      name: options.name,
      categoryId: cat.id,
      material: "Gỗ sồi",
      description: "Mô tả thử nghiệm",
      specs: [],
      customSize: false,
      bestSeller: false,
      wide: false,
      hanging: false,
      tileScale: 90,
      colours: [],
      sizes: options.multiPrice
        ? [
            { name: "1m6", width: 160, depth: 80, height: 75 },
            { name: "1m8", width: 180, depth: 80, height: 75 },
          ]
        : [{ name: "Tiêu chuẩn", width: 160, depth: 80, height: 75 }],
      variants: options.multiPrice
        ? [
            {
              colour: null,
              size: "1m6",
              price: 4_000_000,
              stock: { state: "in-stock" },
            },
            {
              colour: null,
              size: "1m8",
              price: 6_000_000,
              stock: { state: "in-stock" },
            },
          ]
        : [
            {
              colour: null,
              size: "Tiêu chuẩn",
              price: 5_000_000,
              stock: { state: "in-stock" },
            },
          ],
      photos: [
        {
          photoId,
          colour: null,
          role: "main",
          alt: options.name,
          focusX: 50,
          focusY: 50,
          box: null,
        },
      ],
    },
    { userId: null, publish: options.publish ?? true }
  )
  if (typeof id === "string") throw new Error(id)
  return { id, code: `KL-${String(id).padStart(4, "0")}` }
}

test("table navigation, accentless đ/Đ and KL-code search, filters, reload and Back", async ({
  page,
}) => {
  const tag = makeTag()
  const name = `Đồ Kệ Đặc Biệt ${tag}`
  const slug = `do-ke-dac-biet-${tag}`
  const { id, code } = await seedProduct({ name, slug, publish: true })

  try {
    await openAs(page, "lan", "/dashboard/")
    await page.getByRole("link", { name: "Sản phẩm" }).first().click()
    await expect(page).toHaveURL("/dashboard/products")

    const search = page.getByRole("textbox", { name: "Tìm kiếm" })
    await search.fill(`do ke dac biet ${tag}`)
    await page.getByRole("button", { name: "Tìm kiếm" }).click()
    await expect(page).toHaveURL(new RegExp(`q=do\\+ke\\+dac\\+biet\\+${tag}`))
    await expect(page.getByRole("link", { name })).toBeVisible()

    await page.reload()
    await expect(page.getByRole("link", { name })).toBeVisible()

    await search.fill(code)
    await page.getByRole("button", { name: "Tìm kiếm" }).click()
    await expect(page.getByRole("link", { name })).toBeVisible()

    await page.goBack()
    await expect(page).toHaveURL(new RegExp(`q=do\\+ke\\+dac\\+biet\\+${tag}`))

    const numericRes = await page.goto(`/dashboard/products?q=${id}`)
    expect(numericRes?.status()).toBe(200)
    await expect(page.getByRole("link", { name })).toBeVisible()
  } finally {
    await cleanupSlugs([slug])
  }
})

test("inline single-price and multi-price drawer edits reflect on the visitor product page", async ({
  page,
}) => {
  const tag = makeTag()
  const single = {
    name: `Kệ Một Giá ${tag}`,
    slug: `ke-mot-gia-${tag}`,
  }
  const multi = {
    name: `Kệ Đa Giá ${tag}`,
    slug: `ke-da-gia-${tag}`,
  }
  await seedProduct({ ...single, publish: true })
  await seedProduct({ ...multi, publish: true, multiPrice: true })

  try {
    await openAs(page, "lan", `/dashboard/products?q=${tag}`)

    const singleRow = page.getByRole("row").filter({ hasText: single.name })
    await singleRow.getByRole("textbox").fill("5500000")
    await singleRow.getByRole("button", { name: "Lưu" }).click()
    await expect(page.getByText("Đã cập nhật giá")).toBeVisible()

    await page.goto(`/san-pham/${single.slug}`)
    await expect(page.locator("[data-slot=price-now]").first()).toContainText(
      "5.500.000"
    )

    await page.goto(`/dashboard/products?q=${tag}`)
    const multiRow = page.getByRole("row").filter({ hasText: multi.name })
    await multiRow.getByRole("button", { name: "Sửa bảng giá" }).click()
    const dialog = page.getByRole("dialog", {
      name: `Sửa bảng giá “${multi.name}”`,
    })
    await expect(dialog).toBeVisible()
    await dialog.getByRole("textbox").first().fill("4500000")
    await dialog.getByRole("button", { name: "Lưu giá" }).click()
    await expect(dialog).toBeHidden()
    await expect(page.getByText("Đã cập nhật giá")).toBeVisible()

    await page.goto(`/san-pham/${multi.slug}`)
    await expect(page.locator("[data-slot=price-now]").first()).toContainText(
      "4.500.000"
    )
  } finally {
    await cleanupSlugs([single.slug, multi.slug])
  }
})

test("creates a 1-size product using simple mode without opening the variant matrix", async ({
  page,
}) => {
  const tag = makeTag()
  const name = `Kệ Gọn ${tag}`
  const slug = `ke-gon-${tag}`

  try {
    await openAs(page, "lan", "/dashboard/products/new")
    await page.getByLabel("Tên món").fill(name)
    await expect(page.getByLabel("Đường dẫn (slug)")).toHaveValue(slug)
    await page.getByLabel("Chất liệu").fill("Gỗ thông")
    await page.locator("#simple-price").fill("2500000")
    await page.getByRole("button", { name: "Lưu nháp" }).click()
    await expect(page).toHaveURL(/\/dashboard\/products\/\d+$/)
    await expect(page.getByText("Đã tạo món nháp")).toBeVisible()

    const response = await page.goto(`/san-pham/${slug}`)
    expect(response?.status()).toBe(404)
  } finally {
    await cleanupSlugs([slug])
  }
})

test("rejects HEIC and opaque main photo on publish, accepts 6 photos, 2 colours, 2 sizes and switches price on web", async ({
  page,
}) => {
  const tag = makeTag()
  const name = `Kệ Sáu Ảnh ${tag}`
  const slug = `ke-sau-anh-${tag}`

  try {
    await openAs(page, "lan", "/dashboard/products/new")
    await page.getByLabel("Tên món").fill(name)
    await page.locator("#product-category").click()
    await page.getByRole("option", { name: "Tủ", exact: true }).click()
    await expect(page.getByRole("listbox")).toBeHidden()
    await page.getByLabel("Chất liệu").fill("Vải nhung")

    const fileInput = page.locator("#product-photo-upload")
    await fileInput.setInputFiles({
      name: "bad.heic",
      mimeType: "image/heic",
      buffer: makeFakeHeic(),
    })
    await expect(
      page.getByText("Ảnh HEIC chưa dùng được. Hãy đổi sang JPG rồi tải lại.")
    ).toBeVisible()

    await fileInput.setInputFiles({
      name: "room.png",
      mimeType: "image/png",
      buffer: makeOpaquePng(180, 120, 80),
    })
    await expect(page.getByText("Ảnh thêm")).toBeVisible()

    await page.locator("#photo-role-0").click()
    await page.getByRole("option", { name: "Ảnh chính" }).click()
    await page.getByRole("button", { name: "Đăng lên web" }).click()
    await expect(
      page.getByText(
        "Cần ít nhất một ảnh chính đã tách nền (PNG trong suốt) để đăng món."
      )
    ).toBeVisible()

    await fileInput.setInputFiles([
      {
        name: "cut-1.png",
        mimeType: "image/png",
        buffer: makeTransparentPng(20, 40, 60),
      },
      {
        name: "cut-2.png",
        mimeType: "image/png",
        buffer: makeTransparentPng(30, 50, 70),
      },
      {
        name: "cut-3.png",
        mimeType: "image/png",
        buffer: makeTransparentPng(40, 60, 80),
      },
      {
        name: "extra-4.png",
        mimeType: "image/png",
        buffer: makeOpaquePng(90, 90, 90),
      },
      {
        name: "extra-5.png",
        mimeType: "image/png",
        buffer: makeOpaquePng(110, 110, 110),
      },
    ])
    await expect(page.getByText("Đã tách nền").first()).toBeVisible()
    await expect(
      page.locator("[data-slot=photo], [data-slot=cutout]")
    ).toHaveCount(6)

    await page.locator("#photo-role-0").click()
    await page.getByRole("option", { name: "Ảnh thêm" }).click()
    await expect(page.getByRole("listbox")).toBeHidden()
    await page.locator("#photo-role-1").click()
    await page.getByRole("option", { name: "Ảnh chính" }).click()

    await page.getByRole("button", { name: "Thêm màu" }).click()
    await page.getByRole("button", { name: "Thêm màu" }).click()
    await page.locator("#colour-name-0").fill("Nâu")
    await page.locator("#colour-name-1").fill("Xám")

    await page.getByRole("button", { name: "Thêm cỡ" }).click()
    await page.locator("#size-name-0").fill("1m6")
    await page.locator("#size-name-1").fill("2m0")

    await page.locator("#v-0-0-price").fill("5000000")
    await page.locator("#v-0-1-price").fill("5000000")
    await page.locator("#v-1-0-price").fill("7200000")
    await page.locator("#v-1-1-price").fill("7200000")

    await page.getByRole("button", { name: "Đăng lên web" }).click()
    await expect(page).toHaveURL(/\/dashboard\/products\/\d+$/)
    await expect(page.getByText("Đã tạo và đăng món")).toBeVisible()

    await page.goto(`/san-pham/${slug}`)
    await expect(page.locator("[data-slot=price-now]").first()).toContainText(
      "5.000.000"
    )
    await page
      .getByRole("main")
      .locator("label")
      .filter({ hasText: "2m0" })
      .click()
    await expect(page.locator("[data-slot=price-now]").first()).toContainText(
      "7.200.000"
    )
  } finally {
    await cleanupSlugs([slug])
  }
})

test("hide and show lifecycle updates storefront status cleanly", async ({
  page,
}) => {
  const tag = makeTag()
  const slug = `ke-an-hien-${tag}`
  const { id } = await seedProduct({
    name: `Kệ Ẩn Hiện ${tag}`,
    slug,
    publish: true,
  })

  try {
    await openAs(page, "lan", `/dashboard/products/${id}`)
    await page.getByRole("button", { name: "Ẩn", exact: true }).click()
    const hideDialog = page.getByRole("alertdialog", { name: "Ẩn món này?" })
    await hideDialog.getByRole("button", { name: "Ẩn", exact: true }).click()
    await expect(hideDialog).toBeHidden()
    await expect(page.getByText("Đã ẩn món")).toBeVisible()

    const hiddenRes = await page.goto(`/san-pham/${slug}`)
    expect(hiddenRes?.status()).toBe(404)

    await page.goto(`/dashboard/products/${id}`)
    await page.getByRole("button", { name: "Hiện lại" }).click()
    const showDialog = page.getByRole("alertdialog", {
      name: "Hiện lại món này?",
    })
    await showDialog.getByRole("button", { name: "Hiện lại" }).click()
    await expect(showDialog).toBeHidden()
    await expect(page.getByText("Đã hiện lại món")).toBeVisible()

    const shownRes = await page.goto(`/san-pham/${slug}`)
    expect(shownRes?.status()).toBe(200)
  } finally {
    await cleanupSlugs([slug])
  }
})

test("two-browser stale conflict preserves input, history restores, and unsaved blocker guards edits", async ({
  browser,
}) => {
  const tag = makeTag()
  const original = `Kệ Xung Đột ${tag}`
  const slug = `ke-xung-dot-${tag}`
  const { id } = await seedProduct({
    name: original,
    slug,
    publish: true,
  })

  const ctx1 = await browser.newContext()
  const ctx2 = await browser.newContext()
  const p1 = await ctx1.newPage()
  const p2 = await ctx2.newPage()

  try {
    await openAs(p1, "lan", `/dashboard/products/${id}`)
    await openAs(p2, "chu", `/dashboard/products/${id}`)

    await p1.getByLabel("Tên món").fill(`${original} V2`)
    await p1.getByRole("button", { name: "Lưu" }).click()
    await expect(p1.getByText("Đã lưu thay đổi")).toBeVisible()

    const typed = `${original} Tab2`
    await p2.getByLabel("Tên món").fill(typed)
    await p2.getByRole("button", { name: "Lưu" }).click()
    await expect(p2.getByText("Người khác vừa sửa mục này.")).toBeVisible()
    await expect(p2.getByLabel("Tên món")).toHaveValue(typed)

    await p2.getByRole("button", { name: "Xem bản mới" }).click()
    await expect(p2.getByText(`${original} V2`)).toBeVisible()
    await p2.getByRole("button", { name: "Lưu" }).click()
    await expect(p2.getByText("Đã lưu thay đổi")).toBeVisible()

    await p2.getByRole("button", { name: "Lịch sử" }).click()
    const history = p2.getByRole("dialog", { name: /Lịch sử/ })
    await expect(history).toBeVisible()
    await history
      .getByRole("button", { name: /Xem bản lúc/ })
      .last()
      .click()
    await history.getByRole("button", { name: "Khôi phục" }).click()
    await expect(history).toBeHidden()
    await expect(p2.getByLabel("Tên món")).toHaveValue(original)

    await p2.getByLabel("Tên món").fill(`${original} Chưa lưu`)
    await p2.getByRole("link", { name: "Sản phẩm" }).first().click()
    const discard = p2.getByRole("alertdialog", { name: "Bỏ phần đang gõ?" })
    await expect(discard).toBeVisible()
    await discard.getByRole("button", { name: "Gõ tiếp" }).click()
    await expect(discard).toBeHidden()
    await expect(p2.getByLabel("Tên món")).toHaveValue(`${original} Chưa lưu`)

    await p2.getByRole("button", { name: "Lịch sử" }).click()
    await expect(history).toBeVisible()
    await history
      .getByRole("button", { name: /Xem bản lúc/ })
      .last()
      .click()
    await history.getByRole("button", { name: "Khôi phục" }).click()
    const overwrite = p2.getByRole("alertdialog", {
      name: "Ghi đè thay đổi đang gõ?",
    })
    await expect(overwrite).toBeVisible()
    await overwrite.getByRole("button", { name: "Hủy" }).click()
    await expect(overwrite).toBeHidden()
    await expect(p2.getByLabel("Tên món")).toHaveValue(`${original} Chưa lưu`)
    await history.getByRole("button", { name: "Khôi phục" }).click()
    await expect(overwrite).toBeVisible()
    await overwrite.getByRole("button", { name: "Khôi phục" }).click()
    await expect(history).toBeHidden()
    await expect(p2.getByLabel("Tên món")).toHaveValue(original)
  } finally {
    await ctx1.close()
    await ctx2.close()
    await cleanupSlugs([slug])
  }
})

test("sequential typing keeps focus, numeric inputs clear without clamping, and null byte search is safe", async ({
  page,
}) => {
  await openAs(page, "lan", "/dashboard/products/new")

  const scale = page.locator("#product-scale")
  await scale.fill("")
  await expect(scale).toHaveValue("")
  await scale.pressSequentially("80")
  await expect(scale).toHaveValue("80")

  await page.getByRole("button", { name: "Thêm thông số" }).click()
  await page.locator("#spec-label-0").click()
  await page.locator("#spec-label-0").pressSequentially("Tải trọng")
  await expect(page.locator("#spec-label-0")).toHaveValue("Tải trọng")

  await page.getByRole("button", { name: "Thêm màu" }).click()
  await page.locator("#colour-name-0").fill("")
  await page.locator("#colour-name-0").pressSequentially("Gỗ sồi")
  await expect(page.locator("#colour-name-0")).toHaveValue("Gỗ sồi")

  const sizeName = page.locator("#size-name-0")
  await sizeName.fill("")
  await sizeName.pressSequentially("Cỡ lớn")
  await expect(sizeName).toHaveValue("Cỡ lớn")

  const sizeW = page.locator("#size-w-0")
  await sizeW.fill("")
  await expect(sizeW).toHaveValue("")
  await sizeW.pressSequentially("120")
  await expect(sizeW).toHaveValue("120")

  await page.locator("#product-photo-upload").setInputFiles({
    name: "cut.png",
    mimeType: "image/png",
    buffer: makeTransparentPng(20, 40, 60),
  })
  const alt = page.locator("#photo-alt-0")
  await expect(alt).toBeVisible()
  await alt.fill("")
  await alt.pressSequentially("Góc nghiêng")
  await expect(alt).toHaveValue("Góc nghiêng")

  const res = await page.goto("/dashboard/products?q=%00")
  expect(res?.status()).toBe(200)
  await expect(page.getByText("Không tìm thấy món nào")).toBeVisible()
})

test("two-browser inline price and price drawer stale conflicts preserve edits and show newer version", async ({
  browser,
}) => {
  const tag = makeTag()
  const single = {
    name: `Kệ Giá Lệch ${tag}`,
    slug: `ke-gia-lech-${tag}`,
  }
  const multi = {
    name: `Kệ Drawer Lệch ${tag}`,
    slug: `ke-drawer-lech-${tag}`,
  }
  await seedProduct({ ...single, publish: true })
  await seedProduct({ ...multi, publish: true, multiPrice: true })

  const ctx1 = await browser.newContext()
  const ctx2 = await browser.newContext()
  const p1 = await ctx1.newPage()
  const p2 = await ctx2.newPage()

  try {
    await openAs(p1, "chu", `/dashboard/products?q=${tag}`)
    await openAs(p2, "lan", `/dashboard/products?q=${tag}`)

    const row1 = p1.getByRole("row").filter({ hasText: single.name })
    const row2 = p2.getByRole("row").filter({ hasText: single.name })
    await row1.getByRole("textbox").fill("5100000")
    await row1.getByRole("button", { name: "Lưu" }).click()
    await expect(p1.getByText("Đã cập nhật giá")).toBeVisible()

    await row2.getByRole("textbox").fill("5900000")
    await row2.getByRole("button", { name: "Lưu" }).click()
    await expect(row2.getByText("Người khác vừa sửa mục này.")).toBeVisible()
    await expect(row2.getByRole("textbox")).toHaveValue("5900000")

    const multi1 = p1.getByRole("row").filter({ hasText: multi.name })
    const multi2 = p2.getByRole("row").filter({ hasText: multi.name })
    await multi1.getByRole("button", { name: "Sửa bảng giá" }).click()
    const d1 = p1.getByRole("dialog", {
      name: `Sửa bảng giá “${multi.name}”`,
    })
    await expect(d1).toBeVisible()
    await multi2.getByRole("button", { name: "Sửa bảng giá" }).click()
    const d2 = p2.getByRole("dialog", {
      name: `Sửa bảng giá “${multi.name}”`,
    })
    await expect(d2).toBeVisible()

    await d1.getByRole("textbox").first().fill("4200000")
    await d1.getByRole("button", { name: "Lưu giá" }).click()
    await expect(d1).toBeHidden()

    await d2.getByRole("textbox").first().fill("4800000")
    await d2.getByRole("button", { name: "Lưu giá" }).click()
    await expect(d2.getByText("Người khác vừa sửa mục này.")).toBeVisible()
    await expect(d2.getByRole("textbox").first()).toHaveValue("4800000")

    await d2.getByRole("button", { name: "Xem bản mới" }).click()
    await expect(d2.getByText("Bản mới")).toBeVisible()
    await d2.getByRole("button", { name: "Lưu giá" }).click()
    await expect(d2).toBeHidden()
    await expect(p2.getByText("Đã cập nhật giá")).toBeVisible()
  } finally {
    await ctx1.close()
    await ctx2.close()
    await cleanupSlugs([single.slug, multi.slug])
  }
})
