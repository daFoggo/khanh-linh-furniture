import { randomUUID } from "node:crypto"
import { join } from "node:path"

import { expect, test } from "@playwright/test"
import type { Page } from "@playwright/test"
import { createDb } from "@workspace/db/client"
import type { PostContent } from "@workspace/db/post"
import { createPost } from "@workspace/db/posts"
import { createProduct, listCategories } from "@workspace/db/products"
import { photo } from "@workspace/db/schema"

import { findTooWide } from "../../../tooling/large-text"
import { adminUrl, appUrl } from "./helpers/database"
import { holdRequests, readsOneRow } from "./helpers/hold-requests"
import { recordProblems } from "./helpers/problems"
import { openAs } from "./helpers/sign-in"

const db = createDb(appUrl)
const admin = createDb(adminUrl)
const makeTag = () => `b${randomUUID().slice(0, 6)}`
const roomPhoto = join(
  import.meta.dirname,
  "../../../prototype/design/img/s-phong-khach-xanh.webp"
)

const title = (page: Page) => page.getByLabel("Tiêu đề", { exact: true })
const writing = (page: Page) => page.getByRole("textbox", { name: "Nội dung" })
const tool = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true })
const save = (page: Page, name = "Lưu nháp") => tool(page, name).click()

async function readContent(slug: string) {
  const { rows } = await admin.$client.query<{ content: PostContent }>(
    "select content from post where slug = $1",
    [slug]
  )
  return rows[0]?.content
}

async function removePosts(tag: string) {
  await admin.$client.query(
    "delete from revision where entity = 'post' and entity_id in (select id from post where slug like $1)",
    [`%${tag}`]
  )
  await admin.$client.query("delete from post where slug like $1", [`%${tag}`])
}

async function addProduct(tag: string) {
  const category = (await listCategories(db)).find(({ slug }) => slug === "tu")
  if (!category) throw new Error("no category")
  const photoId = "e".repeat(32)
  await admin
    .insert(photo)
    .values({ id: photoId, width: 800, height: 600, transparent: true })
    .onConflictDoNothing()
  const id = await createProduct(
    db,
    {
      slug: `tu-${tag}`,
      name: `Tủ ${tag}`,
      categoryId: category.id,
      material: "Gỗ sồi",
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
      photos: [
        {
          photoId,
          colour: null,
          role: "main",
          alt: `Tủ ${tag}`,
          focusX: 50,
          focusY: 50,
          box: null,
        },
      ],
    },
    { userId: null, publish: true }
  )
  if (typeof id === "string") throw new Error(id)
  return id
}

async function removeProduct(tag: string) {
  const { rows } = await admin.$client.query<{ id: number }>(
    "select id from product where slug = $1",
    [`tu-${tag}`]
  )
  for (const { id } of rows) {
    for (const table of ["product_photo", "variant", "size"]) {
      // oxlint-disable-next-line no-await-in-loop -- the rows go in the order of their keys
      await admin.$client.query(`delete from ${table} where product_id = $1`, [
        id,
      ])
    }
    // oxlint-disable-next-line no-await-in-loop -- the rows go in the order of their keys
    await admin.$client.query(
      "delete from revision where entity = 'product' and entity_id = $1",
      [id]
    )
    // oxlint-disable-next-line no-await-in-loop -- the rows go in the order of their keys
    await admin.$client.query("delete from product where id = $1", [id])
  }
}

async function addDraft(tag: string) {
  const id = await createPost(
    db,
    {
      slug: `bai-${tag}`,
      title: `Bài ${tag}`,
      summary: "",
      cover: null,
      content: {
        type: "doc",
        content: [
          { type: "paragraph", content: [{ type: "text", text: "Bản đầu" }] },
        ],
      },
    },
    { userId: null, publish: false }
  )
  if (typeof id === "string") throw new Error(id)
  return id
}

const paste = (page: Page, html: string) =>
  writing(page).evaluate((element, pasted) => {
    const data = new DataTransfer()
    data.setData("text/html", pasted)
    data.setData("text/plain", "x")
    element.dispatchEvent(
      new ClipboardEvent("paste", {
        clipboardData: data,
        bubbles: true,
        cancelable: true,
      })
    )
  }, html)

async function addCover(page: Page) {
  await page
    .getByLabel("Tải ảnh lên", { exact: true })
    .and(page.locator("input"))
    .setInputFiles(roomPhoto)
  await page.getByLabel("Chữ thay ảnh").fill("Phòng khách xanh")
}

test("a product card in a post shows the price of today, and a draft is not on the web", async ({
  page,
}) => {
  const tag = makeTag()
  const address = `/bai-viet/chon-tu-${tag}`
  try {
    await addProduct(tag)
    await openAs(page, "lan", "/dashboard/posts")
    await page.getByRole("link", { name: "Viết bài" }).click()
    await title(page).fill(`Chọn tủ ${tag}`)
    await expect(page.getByLabel("Đường dẫn (slug)")).toHaveValue(
      `chon-tu-${tag}`
    )
    await writing(page).fill("Tủ này hợp phòng nhỏ.")
    await tool(page, "Thêm thẻ món").click()
    await page.getByLabel("Tìm món").fill(`tu ${tag}`)
    await tool(page, `Chèn thẻ “Tủ ${tag}”`).click()
    await expect(writing(page)).toContainText(`Tủ ${tag}`)
    await save(page)
    await expect(page.getByText("Đã lưu bài nháp")).toBeVisible()
    await expect(page).toHaveURL(/\/dashboard\/posts\/\d+$/)
    expect((await page.request.get(address)).status()).toBe(404)

    await save(page, "Đăng lên web")
    await expect(page.getByText("Thêm ảnh bìa trước khi đăng.")).toBeVisible()
    await addCover(page)
    await save(page, "Đăng lên web")
    await expect(
      page.getByText("Viết đoạn tóm tắt trước khi đăng.")
    ).toBeVisible()
    await page.getByLabel("Tóm tắt").fill("Cách chọn tủ.")
    await save(page, "Đăng lên web")
    await expect(page.getByText("Đã đăng bài lên web")).toBeVisible()
    await expect(page.getByLabel("Đường dẫn (slug)")).toBeDisabled()

    const shop = await page.context().newPage()
    await shop.goto(address)
    const card = shop.getByRole("main").locator("[data-slot=product-tile]")
    await expect(card).toContainText("5.000.000")

    await page.goto(`/dashboard/products?q=${tag}`)
    await page
      .getByRole("textbox", { name: `Giá gốc (đồng) Tủ ${tag}` })
      .fill("6500000")
    await page
      .getByRole("row", { name: tag })
      .getByRole("button", { name: "Lưu" })
      .click()
    await expect(page.getByText("Đã cập nhật giá")).toBeVisible()
    await shop.reload()
    await expect(card).toContainText("6.500.000")
  } finally {
    await removePosts(tag)
    await removeProduct(tag)
  }
})

test("every button of the toolbar leaves something that can be saved", async ({
  page,
}) => {
  const tag = makeTag()
  const problems = recordProblems(page)
  try {
    await addProduct(tag)
    await openAs(page, "lan", "/dashboard/posts/new")
    await title(page).fill(`Đủ nút ${tag}`)
    await writing(page).click()
    const line = async (name: string, text: string) => {
      await tool(page, name).click()
      await expect(tool(page, name)).toHaveAttribute("aria-pressed", "true")
      await expect(writing(page)).toBeFocused()
      await page.keyboard.type(text)
    }
    await line("Tiêu đề lớn", "Lớn")
    await page.keyboard.press("Enter")
    await line("Tiêu đề nhỏ", "Nhỏ")
    await page.keyboard.press("Enter")
    await line("Đậm", "đậm")
    await page.keyboard.press("ControlOrMeta+b")
    await expect(tool(page, "Đậm")).toHaveAttribute("aria-pressed", "false")
    await line("Nghiêng", "nghiêng")
    await page.keyboard.press("ControlOrMeta+i")
    await page.keyboard.press("Enter")
    await line("Danh sách chấm", "chấm")
    await page.keyboard.press("Enter")
    await page.keyboard.press("Enter")
    await line("Danh sách số", "số")
    await page.keyboard.press("Enter")
    await page.keyboard.press("Enter")
    await tool(page, "Liên kết").click()
    await page.getByLabel("Địa chỉ").fill("/danh-muc/sofa")
    await tool(page, "Gắn liên kết").click()
    await expect(writing(page).getByRole("link")).toHaveText("/danh-muc/sofa")

    await tool(page, "Thêm ảnh").click()
    const drawer = page.getByRole("dialog", { name: "Thêm ảnh" })
    await drawer.locator("input[type=file]").setInputFiles(roomPhoto)
    await expect(drawer.getByRole("button", { name: "Đổi ảnh" })).toBeEnabled()
    await drawer.getByRole("button", { name: "Thêm ảnh" }).click()
    await expect(drawer.getByText("Hãy điền ô này")).toBeVisible()
    await drawer.getByLabel("Chữ thay ảnh").fill("Phòng xanh")
    await drawer.getByRole("button", { name: "Thêm ảnh" }).click()
    await expect(
      writing(page).getByRole("img", { name: "Phòng xanh" })
    ).toBeVisible()

    await tool(page, "Sửa ảnh").click()
    const edited = page.getByRole("dialog", { name: "Sửa ảnh" })
    await edited.getByLabel("Chữ thay ảnh").fill("Phòng đã sửa")
    await edited.getByRole("button", { name: "Lưu ảnh" }).click()
    await expect(
      writing(page).getByRole("img", { name: "Phòng đã sửa" })
    ).toBeVisible()

    await tool(page, "Thêm thẻ món").click()
    await page.getByLabel("Tìm món").fill(tag)
    await tool(page, `Chèn thẻ “Tủ ${tag}”`).click()
    await expect(writing(page)).toContainText(`Tủ ${tag}`)
    await save(page)
    await expect(page.getByText("Đã lưu bài nháp")).toBeVisible()

    const content = await readContent(`du-nut-${tag}`)
    expect(content?.content.map(({ type }) => type)).toEqual([
      "heading",
      "heading",
      "paragraph",
      "bulletList",
      "orderedList",
      "paragraph",
      "photo",
      "productCard",
    ])
    expect(JSON.stringify(content)).not.toMatch(/target|nofollow|"class"/)
    expect(content?.content[6]).toMatchObject({
      attrs: { alt: "Phòng đã sửa" },
    })
    expect(content?.content[2]).toEqual({
      type: "paragraph",
      content: [
        { type: "text", text: "đậm", marks: [{ type: "bold" }] },
        { type: "text", text: "nghiêng", marks: [{ type: "italic" }] },
      ],
    })
    expect(problems).toEqual([])
  } finally {
    await removePosts(tag)
    await removeProduct(tag)
  }
})

const word = (level: number, marker: string, text: string) =>
  `<p class=MsoListParagraph style='margin-left:36pt;mso-list:l0 level${level} lfo1'><span style='mso-list:Ignore'>${marker}<span>&nbsp;&nbsp;</span></span>${text}</p>`

test("what Word copies comes in as text that can be saved", async ({
  page,
}) => {
  const tag = makeTag()
  const problems = recordProblems(page)
  try {
    await openAs(page, "lan", "/dashboard/posts/new")
    await title(page).fill(`Từ Word ${tag}`)
    await writing(page).click()
    await paste(
      page,
      `<html><body><h1>Đầu bài</h1>
      ${word(1, "1.", "một")}${word(2, "a.", "hai")}${word(3, "i.", "ba")}${word(4, "1.", "bốn")}${word(1, "2.", "năm")}
      <p>Trước ảnh<img src="https://example.com/a.png"></p>
      <ul type="square"><li>A<ul><li>B<ul><li>C<ul><li>D</li></ul></li></ul></li></ul></li></ul>
      <ol type="a" start="4"><li>bốn a</li></ol>
      <table><tr><td>Ô một</td><td>Ô hai</td></tr></table>
      <p><a href="javascript:alert(1)">bấm vào</a> <a href="https://khanhlinh.vn" target="_blank" class="x">shop</a></p>
      <blockquote><pre><u>còn chữ</u></pre></blockquote></body></html>`
    )
    await expect(writing(page)).toContainText("bấm vào")
    await expect(writing(page).locator("img[src*='example.com']")).toHaveCount(
      0
    )
    await expect(page.getByText("Ảnh dán vào không lưu được")).toBeVisible()
    await expect(page.getByText("Đã bỏ liên kết không dùng được")).toBeVisible()
    await expect(writing(page).getByRole("row")).toHaveCount(1)
    await save(page)
    await expect(page.getByText("Đã lưu bài nháp")).toBeVisible()

    const text = JSON.stringify(await readContent(`tu-word-${tag}`))
    for (const kept of ["Đầu bài", "một", "hai", "ba", "bốn", "năm", "D"]) {
      expect(text).toContain(`"${kept}"`)
    }
    for (const kept of ["Ô một", "Ô hai", "bấm vào", "còn chữ"]) {
      expect(text).toContain(kept)
    }
    expect(text).toContain('"start":4')
    expect(text).toContain("https://khanhlinh.vn")
    expect(text).not.toMatch(/javascript:|example\.com|target|"class"|\d\./)
    await expect(writing(page).locator("ol ol ol")).toHaveCount(1)
    await expect(
      writing(page).locator(":is(ol, ul) :is(ol, ul) :is(ol, ul) :is(ol, ul)")
    ).toHaveCount(0)
    expect(problems).toEqual([])
  } finally {
    await removePosts(tag)
  }
})

test("a link that runs code is refused, and the text stays", async ({
  page,
}) => {
  const tag = makeTag()
  try {
    const id = await addDraft(tag)
    await openAs(page, "lan", `/dashboard/posts/${id}`)
    await writing(page).click()
    await page.keyboard.press("ControlOrMeta+a")
    await tool(page, "Liên kết").click()
    const address = page.getByLabel("Địa chỉ")
    await address.fill("javascript:alert(1)")
    await tool(page, "Gắn liên kết").click()
    await expect(
      page.getByText("Địa chỉ phải bắt đầu bằng https://")
    ).toBeVisible()
    await expect(address).toHaveValue("javascript:alert(1)")
    const behind = page.locator("#post-content")
    await expect(behind).toHaveText("Bản đầu")
    await expect(behind.locator("a")).toHaveCount(0)

    await address.fill("https://khanhlinh.vn")
    await address.press("Enter")
    await expect(
      writing(page).getByRole("link", { name: "Bản đầu" })
    ).toBeVisible()
    await save(page)
    await expect(page.getByText("Đã lưu thay đổi")).toBeVisible()
    expect((await readContent(`bai-${tag}`))?.content).toEqual([
      {
        type: "paragraph",
        content: [
          {
            type: "text",
            text: "Bản đầu",
            marks: [{ type: "link", attrs: { href: "https://khanhlinh.vn" } }],
          },
        ],
      },
    ])
  } finally {
    await removePosts(tag)
  }
})

const words = (text: string, marks: object[] = []) => ({
  type: "text",
  text,
  ...(marks.length > 0 && { marks }),
})
const line = (...content: object[]) => ({ type: "paragraph", content })

test("two browsers on one post, then an old version comes back", async ({
  browser,
}) => {
  const tag = makeTag()
  const contexts = [await browser.newContext(), await browser.newContext()]
  try {
    const id = await addDraft(tag)
    const [first, second] = await Promise.all(
      contexts.map((context) => context.newPage())
    )
    if (!first || !second) throw new Error("no pages")
    await openAs(first, "lan", `/dashboard/posts/${id}`)
    await openAs(second, "chu", `/dashboard/posts/${id}`)
    await writing(first).fill("Bản của Lan")
    await save(first)
    await expect(first.getByText("Đã lưu thay đổi")).toBeVisible()

    await writing(second).fill("Bản của chủ")
    await save(second)
    await expect(second.getByText("Người khác vừa sửa mục này.")).toBeVisible()
    await expect(writing(second)).toHaveText("Bản của chủ")
    const photoId = "c".repeat(32)
    const bold = { type: "bold" }
    const link = { type: "link", attrs: { href: "https://example.org/moi" } }
    const content = {
      type: "doc",
      content: [
        { type: "photo", attrs: { photoId, alt: "Ảnh của Lan" } },
        {
          type: "heading",
          attrs: { level: 3 },
          content: [words("Đo phòng")],
        },
        line(
          words("Bản của Lan "),
          words("xem ", [link]),
          words("sofa", [bold, link])
        ),
        {
          type: "orderedList",
          attrs: { start: 3 },
          content: [
            { type: "listItem", content: [line(words("Đo tường"))] },
            { type: "listItem", content: [line(words("Trừ cửa"))] },
          ],
        },
      ],
    }
    await admin.$client.query(
      `update post set content = $2, cover_photo_id = (select id from photo limit 1),
        cover_alt = 'Bìa của Lan', cover_focus_x = 91, cover_focus_y = 7
      where id = $1`,
      [id, JSON.stringify(content)]
    )
    await tool(second, "Xem bản mới").click()
    const newer = second.getByRole("region", { name: "Bản mới" })
    for (const text of [
      "Ảnh: Bìa của Lan",
      "Lấy nét 91% ngang, 7% dọc",
      "Ảnh: Ảnh của Lan",
      "Tiêu đề nhỏ: Đo phòng",
      "Bản của Lan xem sofa (https://example.org/moi)",
      "3. Đo tường\n4. Trừ cửa",
    ]) {
      // oxlint-disable-next-line no-await-in-loop -- names the part that is not shown
      await expect(newer).toContainText(text, { useInnerText: true })
    }
    await expect(newer.locator("strong")).toContainText("sofa")
    await expect(newer.locator("img").nth(1)).toHaveAttribute(
      "src",
      `/anh/${photoId}-400.webp`
    )
    await save(second)
    await expect(second.getByText("Đã lưu thay đổi")).toBeVisible()

    await writing(second).fill("Chưa lưu")
    await second.getByRole("link", { name: "Bài viết" }).first().click()
    const discard = second.getByRole("alertdialog", {
      name: "Bỏ phần đang gõ?",
    })
    await discard.getByRole("button", { name: "Gõ tiếp" }).click()
    await expect(writing(second)).toHaveText("Chưa lưu")

    await tool(second, "Lịch sử").click()
    const history = second.getByRole("dialog", { name: /Lịch sử/ })
    await history
      .getByRole("button", { name: /Xem bản lúc/ })
      .last()
      .click()
    await expect(history.getByText("Bản đầu")).toBeVisible()
    await history.getByRole("button", { name: "Khôi phục" }).click()
    const overwrite = second.getByRole("alertdialog", {
      name: "Ghi đè phần đang gõ?",
    })
    await overwrite.getByRole("button", { name: "Khôi phục" }).click()
    await expect(history).toBeHidden()
    await expect(writing(second)).toHaveText("Bản đầu")
  } finally {
    await Promise.all(contexts.map((context) => context.close()))
    await removePosts(tag)
  }
})

test("long words fit a narrow phone, and arrows walk the toolbar", async ({
  page,
}) => {
  const tag = makeTag()
  const long = "Dàiliềnmộtmạch".repeat(12)
  try {
    const id = await addDraft(tag)
    await page.setViewportSize({ width: 320, height: 800 })
    await openAs(page, "lan", `/dashboard/posts/${id}`)
    await writing(page).fill(long)
    await title(page).fill(long)
    await page.getByLabel("Đường dẫn (slug)").fill(`bai-dai-${tag}`)
    await addCover(page)
    expect(await findTooWide(page)).toEqual([])
    const tops = await page
      .getByRole("group", { name: "Thanh công cụ soạn bài" })
      .locator("..")
      .getByRole("button")
      .evaluateAll((buttons) =>
        buttons.map((button) => Math.round(button.getBoundingClientRect().top))
      )
    expect(tops).toHaveLength(10)
    expect(new Set(tops).size).toBeLessThanOrEqual(2)

    await tool(page, "Thêm thẻ món").click()
    const picker = page.locator("[data-slot=drawer-body]")
    await expect(picker).toHaveCSS("--fade-end", "32px")
    await expect(picker).toHaveCSS("--fade-start", "0px")
    await picker.evaluate((element) => {
      element.scrollTop = element.scrollHeight
    })
    await expect(picker).toHaveCSS("--fade-end", "0px")
    await expect(picker).toHaveCSS("--fade-start", "32px")
    await page.keyboard.press("Escape")
    await expect(picker).toBeHidden()

    await tool(page, "Tiêu đề lớn").focus()
    await page.keyboard.press("ArrowRight")
    await expect(tool(page, "Tiêu đề nhỏ")).toBeFocused()
    await page.keyboard.press("Enter")
    await expect(
      writing(page).getByRole("heading", { level: 3, name: long })
    ).toBeVisible()
    expect(await findTooWide(page)).toEqual([])
    await save(page)
    await expect(page.getByText("Đã lưu thay đổi")).toBeVisible()
    await page.goto("/dashboard/posts")
    await expect(page.getByRole("link", { name: long })).toBeVisible()
    expect(await findTooWide(page)).toEqual([])
  } finally {
    await removePosts(tag)
  }
})

test("the address of the list keeps the search, the state and the page", async ({
  page,
}) => {
  const tag = makeTag()
  const entry = page.getByRole("link", { name: `Bài ${tag}` })
  const search = page.getByRole("textbox", { name: "Tìm kiếm" })
  const choose = async (name: string) => {
    await page.getByRole("combobox", { name: "Lọc trạng thái" }).click()
    await page.getByRole("option", { name, exact: true }).click()
  }
  const read = async (query: string) => {
    const answer = await page.goto(`/dashboard/posts?${query}`)
    expect(answer?.status()).toBe(200)
  }
  try {
    const id = await addDraft(tag)
    await openAs(page, "lan", "/dashboard/posts")
    await expect(search).toBeEditable()
    await search.fill(`bai ${tag}`)
    await tool(page, "Tìm kiếm").click()
    await expect(page).toHaveURL(`/dashboard/posts?q=bai+${tag}`)
    await expect(entry).toBeVisible()
    await expect(page.getByText("Trang 1/1 · 1 bài")).toBeVisible()

    await choose("Đã ẩn")
    await expect(page).toHaveURL(`/dashboard/posts?status=hidden&q=bai+${tag}`)
    await expect(page.getByText("Không tìm thấy bài nào")).toBeVisible()
    await page.reload()
    await expect(page.getByText("Không tìm thấy bài nào")).toBeVisible()
    await expect(search).toHaveValue(`bai ${tag}`)

    await page.goBack()
    await expect(page).toHaveURL(`/dashboard/posts?q=bai+${tag}`)
    await expect(entry).toBeVisible()
    await page.goBack()
    await expect(page).toHaveURL("/dashboard/posts")
    await expect(search).toHaveValue("")

    await read(`q=${tag}&status=draft&page=99`)
    await expect(entry).toBeVisible()
    await expect(page.getByText("Trang 1/1 · 1 bài")).toBeVisible()

    await admin.$client.query("update post set title = $1 where id = $2", [
      `Bài ${tag} 7055 chữ`,
      id,
    ])
    await read("q=7055")
    await expect(page).toHaveURL("/dashboard/posts?q=7055")
    await expect(search).toHaveValue("7055")
    await expect(entry).toBeVisible()
    await read("q=%00")
    await expect(page.getByText("Không tìm thấy bài nào")).toBeVisible()
  } finally {
    await removePosts(tag)
  }
})

test("a long list comes in pages", async ({ page }) => {
  const tag = makeTag()
  const rows = page.getByRole("rowheader")
  try {
    await admin.$client.query(
      "insert into post (slug, title, summary, content) select 'bai-' || n || '-' || $1, 'Bài ' || n || ' ' || $1, '', '{\"type\":\"doc\",\"content\":[]}' from generate_series(1, 25) n",
      [tag]
    )
    await openAs(page, "lan", "/dashboard/posts?q=" + tag)
    await expect(rows).toHaveCount(24)
    await page.getByRole("link", { name: "Sau", exact: true }).click()
    await expect(page).toHaveURL(`/dashboard/posts?q=${tag}&page=2`)
    await expect(rows).toHaveCount(1)
    const back = page.getByRole("link", { name: "Trước", exact: true })
    await expect(back).not.toHaveAttribute("aria-current")
    await back.click()
    await expect(page).toHaveURL(`/dashboard/posts?q=${tag}`)
    await expect(rows).toHaveCount(24)
    await page.goBack()
    await expect(rows).toHaveCount(1)
  } finally {
    await removePosts(tag)
  }
})

test("an editor that did not load says so, and the rest can be saved before the reload", async ({
  page,
}) => {
  const tag = makeTag()
  const missing = page.getByText("Chưa tải được khung soạn thảo.")
  const scripts = /\/assets\/post-editor-[^/]+\.js/
  try {
    await page.route(scripts, (route) => route.abort())
    await openAs(page, "lan", "/dashboard/posts/new")
    await expect(missing).toBeVisible()
    await title(page).fill(`Bài ${tag}`)
    page.once("dialog", (dialog) => void dialog.dismiss())
    await tool(page, "Tải lại trang").click()
    await expect(title(page)).toHaveValue(`Bài ${tag}`)
    await save(page)
    await expect(page).toHaveURL(/\/dashboard\/posts\/\d+$/)
    await expect(missing).toBeVisible()
    await page.unroute(scripts)
    await tool(page, "Tải lại trang").click()
    await expect(writing(page)).toBeVisible()
    await expect(title(page)).toHaveValue(`Bài ${tag}`)
  } finally {
    await removePosts(tag)
  }
})

test("nothing can be typed from the first save of a post until its own page opens", async ({
  page,
}) => {
  const tag = makeTag()
  const text = page.locator("#post-content")
  const typeMore = async () => {
    await text.click({ force: true })
    await page.keyboard.type("Gõ thêm.")
    await expect(text).toHaveText("Đã gửi.")
    await expect(title(page)).toBeDisabled()
  }
  try {
    await openAs(page, "lan", "/dashboard/posts/new")
    await title(page).fill(`Bài ${tag}`)
    await writing(page).fill("Đã gửi.")
    const answerSave = await holdRequests(page, "**/_serverFn/**", "POST")
    const answerPage = await holdRequests(page, readsOneRow)
    await save(page)
    await expect(title(page)).toBeDisabled()
    await typeMore()
    answerSave()
    await expect(page.getByText("Đã lưu bài nháp")).toBeVisible()
    await typeMore()
    answerPage()
    await expect(page).toHaveURL(/\/dashboard\/posts\/\d+$/)
    await expect(title(page)).toBeEnabled()
    await expect(writing(page)).toHaveText("Đã gửi.")
  } finally {
    await removePosts(tag)
  }
})

test("Back from a new post that is still opening gives the form back", async ({
  page,
}) => {
  const tag = makeTag()
  try {
    await openAs(page, "lan", "/dashboard/posts/new")
    await title(page).fill(`Bài ${tag}`)
    const answerPage = await holdRequests(page, readsOneRow)
    await save(page)
    await expect(page.getByText("Đã lưu bài nháp")).toBeVisible()
    await expect(title(page)).toBeDisabled()
    await page.goBack()
    await page
      .getByRole("alertdialog", { name: "Bỏ phần đang gõ?" })
      .getByRole("button", { name: "Bỏ", exact: true })
      .click()
    await expect(title(page)).toBeEnabled()
    answerPage()
  } finally {
    await removePosts(tag)
  }
})

test("a post of photos alone is published from its form, with a summary of two lines", async ({
  page,
}) => {
  const tag = makeTag()
  try {
    const id = await addDraft(tag)
    await openAs(page, "lan", `/dashboard/posts/${id}`)
    await page.getByLabel("Tóm tắt").fill("Dòng một.\n Dòng hai.")
    await addCover(page)
    await writing(page).fill("")
    await save(page, "Đăng lên web")
    await expect(page.getByText("Viết nội dung trước khi đăng.")).toBeVisible()
    await tool(page, "Thêm ảnh").click()
    const drawer = page.getByRole("dialog", { name: "Thêm ảnh" })
    await drawer.locator("input[type=file]").setInputFiles(roomPhoto)
    await expect(drawer.getByRole("button", { name: "Đổi ảnh" })).toBeEnabled()
    await drawer.getByLabel("Chữ thay ảnh").fill("Ghế cạnh cửa sổ")
    await drawer.getByRole("button", { name: "Thêm ảnh" }).click()
    await save(page, "Đăng lên web")
    await expect(page.getByText("Đã đăng bài lên web")).toBeVisible()
    const { rows } = await admin.$client.query<{ summary: string }>(
      "select summary from post where id = $1",
      [id]
    )
    expect(rows[0]?.summary).toBe("Dòng một. Dòng hai.")
  } finally {
    await removePosts(tag)
  }
})

test("a hidden draft is not offered for publishing", async ({ page }) => {
  const tag = makeTag()
  try {
    const id = await addDraft(tag)
    await admin.$client.query(
      "update post set hidden_at = now() where id = $1",
      [id]
    )
    await openAs(page, "lan", `/dashboard/posts/${id}`)
    await expect(tool(page, "Lưu nháp")).toBeVisible()
    await expect(tool(page, "Đăng lên web")).toHaveCount(0)
  } finally {
    await removePosts(tag)
  }
})

test("an ended session keeps what was typed", async ({ page }) => {
  const tag = makeTag()
  try {
    const id = await addDraft(tag)
    await openAs(page, "lan", `/dashboard/posts/${id}`)
    await writing(page).fill("Chưa kịp lưu")
    await page.context().clearCookies()
    await save(page)
    await expect(page.getByText("Phiên đã kết thúc")).toBeVisible()
    await expect(page).toHaveURL(`/dashboard/posts/${id}`)
    await expect(writing(page)).toHaveText("Chưa kịp lưu")
  } finally {
    await removePosts(tag)
  }
})

async function chooseInList(page: Page, tag: string, name: string) {
  await tool(page, `Việc với “Bài ${tag}”`).click()
  await page.getByRole("menuitem", { name }).click()
  await page.getByRole("alertdialog").getByRole("button", { name }).click()
}

test("a hidden post leaves the web and comes back", async ({ page }) => {
  const tag = makeTag()
  const address = `/bai-viet/bai-${tag}`
  const status = async () => (await page.request.get(address)).status()
  try {
    const id = await addDraft(tag)
    await openAs(page, "lan", `/dashboard/posts/${id}`)
    await page.getByLabel("Tóm tắt").fill("Tóm tắt ngắn.")
    await addCover(page)
    await save(page, "Đăng lên web")
    await expect(page.getByText("Đã đăng bài lên web")).toBeVisible()
    expect(await status()).toBe(200)

    await page.goto("/dashboard/posts")
    await chooseInList(page, tag, "Ẩn")
    await expect(page.getByText("Đã ẩn bài")).toBeVisible()
    expect(await status()).toBe(404)
    await chooseInList(page, tag, "Hiện lại")
    await expect(page.getByText("Đã hiện lại bài")).toBeVisible()
    expect(await status()).toBe(200)
  } finally {
    await removePosts(tag)
  }
})

const cells = (page: Page, row: number) =>
  writing(page).getByRole("row").nth(row).locator("th, td")
const savedRows = async (slug: string) => {
  const saved = (await readContent(slug))?.content.filter(
    (block) => block.type === "table"
  )
  return saved?.map(({ content }) =>
    content.map((row) =>
      row.content.map((cell) =>
        cell.content
          .map((text) =>
            (text.content ?? [])
              .map((part) => (part.type === "text" ? part.text : "\n"))
              .join("")
          )
          .join(" / ")
      )
    )
  )
}
const inMenu = async (page: Page, name: string) => {
  await tool(page, "Sửa bảng").click()
  await page.getByRole("menuitem", { name, exact: true }).click()
}

test("a table is made, filled by keyboard, changed, and read on the web", async ({
  page,
}) => {
  const tag = makeTag()
  const problems = recordProblems(page)
  try {
    const id = await addDraft(tag)
    await openAs(page, "lan", `/dashboard/posts/${id}`)
    await writing(page).getByText("Bản đầu").click()
    await tool(page, "Thêm bảng").click()
    await expect(writing(page)).toBeFocused()
    await expect(tool(page, "Sửa bảng")).toBeVisible()
    await expect(tool(page, "Tiêu đề lớn")).toBeDisabled()
    for (const text of ["Số người", "Dài", "Phòng", "4", "120 cm", "9 m²"]) {
      // oxlint-disable-next-line no-await-in-loop -- one cell is typed after the other
      await page.keyboard.type(text)
      // oxlint-disable-next-line no-await-in-loop -- one cell is typed after the other
      await page.keyboard.press("Tab")
    }
    await page.keyboard.type("6")
    await inMenu(page, "Thêm hàng ở dưới")
    await expect(writing(page)).toBeFocused()
    await expect(writing(page).getByRole("row")).toHaveCount(4)
    await inMenu(page, "Xóa hàng này")
    await expect(writing(page).getByRole("row")).toHaveCount(3)
    await cells(page, 1).nth(2).click()
    await inMenu(page, "Xóa cột này")
    for (let columns = 2; columns < 6; columns += 1) {
      // oxlint-disable-next-line no-await-in-loop -- one column comes after the other
      await inMenu(page, "Thêm cột bên phải")
      // oxlint-disable-next-line no-await-in-loop -- one column comes after the other
      await expect(cells(page, 0)).toHaveCount(columns + 1)
    }
    await tool(page, "Sửa bảng").click()
    await expect(
      page.getByRole("menuitem", { name: "Thêm cột bên phải" })
    ).toHaveAttribute("aria-disabled", "true")
    await expect(page.locator("[role=menu]:focus-within")).toBeVisible()
    await page.keyboard.press("Escape")
    await expect(writing(page)).toBeFocused()

    await page.getByLabel("Tóm tắt").fill("Tóm tắt")
    await addCover(page)
    await save(page, "Đăng lên web")
    await expect(page.getByText("Đã đăng bài lên web")).toBeVisible()
    const rows = [
      ["Số người", "", "", "", "", "Dài"],
      ["4", "", "", "", "", "120 cm"],
      ["", "", "", "", "", ""],
    ]
    expect(await savedRows(`bai-${tag}`)).toEqual([rows])

    await page.goto(`/bai-viet/bai-${tag}`)
    const shown = page.getByRole("main").getByRole("table")
    await expect(shown.getByRole("columnheader")).toHaveText(rows[0] ?? [])
    await expect(shown.getByRole("row")).toHaveCount(3)

    await page.goto(`/dashboard/posts/${id}`)
    await cells(page, 0).first().click()
    await inMenu(page, "Xóa cả bảng")
    await expect(writing(page).getByRole("table")).toHaveCount(0)
    await expect(tool(page, "Thêm bảng")).toBeVisible()
    expect(problems).toEqual([])
  } finally {
    await removePosts(tag)
  }
})

const tall = (count: number) =>
  `<table>${Array.from({ length: count }, (_, row) => `<tr><td>h${row}</td><td>b</td></tr>`).join("")}</table>`

const wordTable = `<html xmlns:o="urn:schemas-microsoft-com:office:office"><body><!--StartFragment-->
  <p class=MsoNormal>Bảng kích thước<o:p></o:p></p>
  <table class=MsoTableGrid border=1 cellspacing=0 style='border-collapse:collapse'>
  <tr><td width=200 colspan=2 style='width:150pt'><p class=MsoNormal align=center><b>Bàn<o:p></o:p></b></p></td>
  <td width=100><p class=MsoNormal><b>Phòng</b></p></td></tr>
  <tr><td rowspan=2><p class=MsoNormal>Tròn</p></td><td><p class=MsoNormal>110 cm</p><p class=MsoNormal>cao 74</p></td><td><p class=MsoNormal>9 m²</p></td></tr>
  <tr><td><p class=MsoNormal>130 cm</p></td></tr>
  </table><p class=MsoNormal>Sau bảng</p><!--EndFragment--></body></html>`
const docsTable = `<meta charset='utf-8'><b style="font-weight:normal;" id="docs-internal-guid-1a2b"><div dir="ltr" style="margin-left:0pt;" align="left">
  <table style="border:none;border-collapse:collapse;table-layout:fixed;width:468pt"><colgroup><col /><col /></colgroup><tbody>
  <tr style="height:0pt"><td style="border-left:solid #000 1pt;padding:5pt"><h2 dir="ltr"><span style="font-weight:700;">Chất liệu</span></h2></td>
  <td style="padding:5pt"><p dir="ltr"><span style="font-weight:700;">Giữ sạch</span></p></td></tr>
  <tr><td><p dir="ltr"><span style="font-weight:400;">Gỗ sồi</span></p></td>
  <td><ul><li dir="ltr"><p dir="ltr" role="presentation"><span style="font-weight:400;">Lau khô</span></p></li><li dir="ltr"><p dir="ltr" role="presentation"><span style="font-weight:400;">Lót nồi</span></p></li></ul></td></tr>
  </tbody></table></div></b>`

test("a table from Word or Google Docs keeps its rows and columns, and one that is too big says so", async ({
  page,
}) => {
  const tag = makeTag()
  const problems = recordProblems(page)
  const slug = `bai-${tag}`
  try {
    const id = await addDraft(tag)
    await openAs(page, "lan", `/dashboard/posts/${id}`)
    const pasteAlone = async (html: string) => {
      await writing(page).click()
      await page.keyboard.press("ControlOrMeta+a")
      await page.keyboard.press("Delete")
      await paste(page, html)
    }
    const saved = async () => {
      await save(page)
      await expect(page.getByText("Đã lưu thay đổi").last()).toBeVisible()
      return savedRows(slug)
    }
    await pasteAlone(wordTable)
    await expect(writing(page)).toContainText("Sau bảng")
    expect(await saved()).toEqual([
      [
        ["Bàn", "", "Phòng"],
        ["Tròn", "110 cm / cao 74", "9 m²"],
        ["", "130 cm", ""],
      ],
    ])

    await pasteAlone(docsTable)
    await expect(writing(page)).toContainText("Lót nồi")
    await expect(writing(page).locator("td strong")).toHaveCount(2)
    await save(page)
    await expect
      .poll(() => savedRows(slug))
      .toEqual([
        [
          ["Chất liệu", "Giữ sạch"],
          ["Gỗ sồi", "Lau khô / Lót nồi"],
        ],
      ])

    const grid =
      "<table><tr><td><div>a</div></td><td><div><p>b</p></div></td></tr><tr><td>c</td><td>d</td></tr></table>"
    await pasteAlone(`<table><tr><td>${grid}</td></tr></table>`)
    await expect(writing(page).getByRole("row")).toHaveCount(2)
    await save(page)
    await expect
      .poll(() => savedRows(slug))
      .toEqual([
        [
          ["a", "b"],
          ["c", "d"],
        ],
      ])

    await pasteAlone(
      "<table><tr><td><h2>Lưu ý</h2><ul><li>Lau khô</li><li>Lót nồi</li></ul></td></tr></table><table><tr><td>Hết</td></tr></table>"
    )
    await expect(
      writing(page).getByRole("heading", { name: "Lưu ý" })
    ).toBeVisible()
    await expect(writing(page).getByRole("listitem")).toHaveCount(2)
    await expect(writing(page).getByRole("table")).toHaveCount(0)

    const tooBig = page.getByText("Bảng dán vào có hơn 50 hàng, hơn 6 cột")
    await expect(tooBig).toHaveCount(0)
    await pasteAlone(
      `<table><tr><td>${grid}</td><td>e</td></tr><tr><td>g</td><td>h</td></tr></table>`
    )
    await expect(tooBig).toBeVisible()
    await expect(writing(page).getByRole("row")).toHaveCount(2)

    await pasteAlone(tall(51))
    await expect(
      page.getByText("Bảng dán vào có hơn 50 hàng, hơn 6 cột")
    ).toBeVisible()
    await expect(writing(page)).toContainText("h50")
    await expect(writing(page).getByRole("table")).toHaveCount(0)

    await pasteAlone(tall(50))
    await expect(writing(page).getByRole("row")).toHaveCount(50)
    await cells(page, 49).first().click()
    await paste(page, tall(2))
    await expect(
      page.getByText("Bảng trong bài có nhiều nhất 50 hàng và 6 cột")
    ).toBeVisible()
    await expect(writing(page).getByRole("row")).toHaveCount(50)
    expect(problems).toEqual([])
  } finally {
    await removePosts(tag)
  }
})

test("a guide names its writer and the day its text changed, and hiding it changes neither", async ({
  page,
}) => {
  const tag = makeTag()
  const address = `/bai-viet/bai-${tag}`
  const main = page.getByRole("main")
  const today = new Intl.DateTimeFormat("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date())
  try {
    const id = await addDraft(tag)
    await openAs(page, "lan", `/dashboard/posts/${id}`)
    await page.getByLabel("Tóm tắt").fill("Tóm tắt")
    await addCover(page)
    await save(page, "Đăng lên web")
    await expect(page.getByText("Đã đăng bài lên web")).toBeVisible()
    await page.goto(address)
    await expect(main).toContainText("Khánh Linh")
    await expect(main).not.toContainText("Cập nhật ngày")

    await admin.$client.query(
      "update post set published_at = '2026-05-01T05:00:00Z' where id = $1",
      [id]
    )
    await page.goto(address)
    await expect(main).toContainText("01/05/2026")
    await admin.$client.query(
      "update revision set created_at = '2026-05-01T04:00:00Z' where entity = 'post' and entity_id = $1",
      [id]
    )
    await page.goto("/dashboard/posts")
    await chooseInList(page, tag, "Ẩn")
    await expect(page.getByText("Đã ẩn bài")).toBeVisible()
    await chooseInList(page, tag, "Hiện lại")
    await expect(page.getByText("Đã hiện lại bài")).toBeVisible()
    await page.goto(address)
    await expect(main).not.toContainText("Cập nhật ngày")

    await page.goto(`/dashboard/posts/${id}`)
    await page.getByLabel("Người viết").fill("Trần Thị Lan")
    await page.getByLabel("Giới thiệu ngắn").fill("Thợ mộc từ năm 2012.")
    await save(page, "Lưu")
    await expect(page.getByText("Đã lưu thay đổi")).toBeVisible()
    await page.goto(address)
    await expect(main).toContainText("Trần Thị Lan")
    await expect(main).toContainText("Thợ mộc từ năm 2012.")
    await expect(main).toContainText(`Cập nhật ngày ${today}`)
  } finally {
    await removePosts(tag)
  }
})
