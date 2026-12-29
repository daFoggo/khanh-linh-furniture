import { expect, test } from "@playwright/test"
import type { Browser, Page } from "@playwright/test"

import { newPerson } from "./helpers/people"
import { accountMenu, openAs, signIn } from "./helpers/sign-in"

const row = (page: Page, name: string) =>
  page.getByRole("row", { name: new RegExp(`^${name} `) })

async function act(page: Page, name: string, item: string) {
  await page.getByRole("button", { name: `Việc với ${name}` }).click()
  await page.getByRole("menuitem", { name: item, exact: true }).click()
  const role = /^(Khóa|Mở khóa)$/.test(item) ? "alertdialog" : "dialog"
  return page.getByRole(role, { name })
}

async function openOwner(browser: Browser, name = "chu") {
  const context = await browser.newContext()
  const page = await context.newPage()
  await openAs(page, name, "/dashboard/accounts")
  return page
}

const ended = "/login?redirect=%2Fdashboard%2Fpassword&error=ended"

test("an owner adds a person, who signs in", async ({ page, browser }) => {
  const owner = await openOwner(browser)
  const taken = await newPerson()
  const name = `bay-${taken}`
  await owner.getByRole("button", { name: "Thêm người" }).click()
  const dialog = owner.getByRole("dialog", { name: "Thêm người", exact: true })
  await dialog.getByLabel("Tên").fill(name)
  await dialog.getByLabel("Email").fill(` ${taken.toUpperCase()}@Example.test `)
  await dialog
    .getByLabel("Mật khẩu", { exact: true })
    .fill("long enough for it")
  const add = dialog.getByRole("button", { name: "Thêm người" })
  await add.click()
  await expect(dialog.getByRole("alert")).toHaveText(
    "Email này đã có tài khoản."
  )
  await expect(dialog.getByLabel("Email")).toBeFocused()
  await dialog.getByLabel("Email").fill(`${name}@example.test`)
  await add.click()
  await expect(dialog).toBeHidden()
  await expect(row(owner, name)).toContainText("Nhân viên")
  await expect(owner.getByRole("button", { name: "Thêm người" })).toBeFocused()

  await page.goto("/login")
  await signIn(page, name, "long enough for it")
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    `Chào ${name}`
  )
})

test("on a phone the role and the lock stand under the name", async ({
  page,
}) => {
  const name = await newPerson()
  await page.setViewportSize({ width: 390, height: 844 })
  await openAs(page, "chu", "/dashboard/accounts")
  const head = page.getByRole("rowheader").filter({ hasText: name })
  await expect(head.getByText("Nhân viên")).toBeVisible()
  await expect(head.getByText("Đang dùng", { exact: true })).toBeVisible()
  const lock = await act(page, name, "Khóa")
  await lock.getByRole("button", { name: "Khóa" }).click()
  await expect(head.getByText("Đã khóa", { exact: true })).toBeVisible()
})

test("a locked person leaves at once, and comes back after the unlock", async ({
  page,
  browser,
}) => {
  const name = await newPerson()
  await openAs(page, name, "/dashboard/password")
  const owner = await openOwner(browser)
  const lock = await act(owner, name, "Khóa")
  await lock.getByRole("button", { name: "Khóa" }).click()
  await expect(row(owner, name)).toContainText("Đã khóa")

  await page.reload()
  await expect(page).toHaveURL(ended)
  await expect(page.getByText("Phiên đã kết thúc")).toBeVisible()
  await signIn(page, name)
  await expect(page.getByRole("alert")).toHaveText(
    "Email hoặc mật khẩu không đúng."
  )

  const unlock = await act(owner, name, "Mở khóa")
  await unlock.getByRole("button", { name: "Mở khóa" }).click()
  await expect(row(owner, name)).toContainText("Đang dùng")
  await page.getByRole("button", { name: "Đăng nhập" }).click()
  await expect(page).toHaveURL("/dashboard/password")
})

test("a reset ends the open pages and the old password", async ({
  page,
  browser,
}) => {
  const name = await newPerson()
  await openAs(page, name, "/dashboard/password")
  const owner = await openOwner(browser)
  const dialog = await act(owner, name, "Đặt lại mật khẩu")
  await dialog.getByLabel("Mật khẩu mới").fill("a brand new one")
  await dialog.getByRole("button", { name: "Đặt lại mật khẩu" }).click()
  await expect(owner.getByText("Đã đặt lại mật khẩu")).toBeVisible()

  await page.getByLabel("Mật khẩu hiện tại").fill("password")
  await page.getByLabel("Mật khẩu mới").fill("long enough for it")
  await page.getByRole("button", { name: "Đổi mật khẩu" }).click()
  await expect(page).toHaveURL(ended)
  await signIn(page, name)
  await expect(page.getByRole("alert")).toBeVisible()
  await signIn(page, name, "a brand new one")
  await expect(page).toHaveURL("/dashboard/password")
})

test("a person who is no longer an owner loses the page and the menu", async ({
  page,
  browser,
}) => {
  const name = await newPerson("owner")
  await openAs(page, name, "/dashboard/accounts")
  const owner = await openOwner(browser)
  const dialog = await act(owner, name, "Sửa")
  await dialog.getByLabel("Vai trò").click()
  await owner.getByRole("option", { name: "Nhân viên" }).click()
  await dialog.getByRole("button", { name: "Lưu" }).click()
  await expect(row(owner, name)).toContainText("Nhân viên")

  const response = await page.reload()
  expect(response?.status()).toBe(403)
  await expect(accountMenu(page)).toBeVisible()
  await expect(
    page.getByRole("navigation").getByRole("link", { name: "Tài khoản" })
  ).toHaveCount(0)
})

test("on your own row only the name can change", async ({ page }) => {
  const name = await newPerson("owner")
  await openAs(page, name, "/dashboard/accounts")
  await expect(row(page, name)).toContainText("Bạn")
  await page.getByRole("button", { name: `Việc với ${name}` }).click()
  await expect(page.getByRole("menuitem")).toHaveText(["Sửa"])
  await page.getByRole("menuitem", { name: "Sửa" }).click()
  const dialog = page.getByRole("dialog", { name })
  await expect(dialog.getByLabel("Vai trò")).toHaveCount(0)
  await dialog.getByLabel("Tên").fill(`${name}-new`)
  await dialog.getByRole("button", { name: "Lưu" }).click()
  await expect(
    accountMenu(page, new RegExp(`^Menu tài khoản của ${name}-new$`))
  ).toBeVisible()
  await expect(
    page.getByRole("button", { name: `Việc với ${name}-new` })
  ).toBeFocused()
})

test("a row opens its person with the mouse and the keyboard, and takes the focus back", async ({
  page,
}) => {
  const name = await newPerson()
  await openAs(page, "chu", "/dashboard/accounts")
  const open = page.getByRole("button", { name, exact: true })
  await expect(open).toBeEnabled()
  const dialog = page.getByRole("dialog", { name })
  await row(page, name).getByText("Nhân viên").last().click({ force: true })
  await expect(dialog.getByLabel("Tên")).toHaveValue(name)
  await page.keyboard.press("Escape")
  await expect(dialog).toBeHidden()
  await expect(open).toBeFocused()
  await page.keyboard.press("Enter")
  await expect(dialog).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(dialog).toBeHidden()
  await expect(open).toBeFocused()
})

test("Escape closes the open list of roles and not the dialog around it", async ({
  page,
}) => {
  await openAs(page, "chu", "/dashboard/accounts")
  await page.getByRole("button", { name: "Thêm người" }).click()
  const dialog = page.getByRole("dialog", { name: "Thêm người", exact: true })
  const role = dialog.getByLabel("Vai trò")
  await role.click()
  await expect(page.getByRole("listbox")).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(page.getByRole("listbox")).toBeHidden()
  await expect(dialog).toBeVisible()
  await expect(role).toBeFocused()
  await page.keyboard.press("Escape")
  await expect(dialog).toBeHidden()
})

test("a dialog that is closed keeps nothing", async ({ page }) => {
  await openAs(page, "chu", "/dashboard/accounts")
  const add = page.getByRole("button", { name: "Thêm người" })
  await add.click()
  const dialog = page.getByRole("dialog", { name: "Thêm người", exact: true })
  await dialog.getByLabel("Tên").fill("Draft")
  await page.keyboard.press("Escape")
  await page.getByRole("button", { name: "Bỏ" }).click()
  await expect(dialog).toBeHidden()
  await expect(add).toBeFocused()
  await add.click()
  await expect(dialog.getByLabel("Tên")).toHaveValue("")
})

test("the functions of the page answer owners only", async ({
  page,
  browser,
}) => {
  const owner = await openOwner(browser)
  const asked = owner.waitForRequest((request) => request.method() === "POST")
  const name = await newPerson()
  await owner.reload()
  await expect(accountMenu(owner)).toBeEnabled()
  const dialog = await act(owner, name, "Khóa")
  await dialog.getByRole("button", { name: "Khóa" }).click()
  const original = await asked
  expect(new URL(original.url()).pathname).toMatch(/^\/dashboard\/_serverFn\//)
  await expect(row(owner, name)).toContainText("Đã khóa")

  const send = async (from: Page) => {
    const {
      cookie: _cookie,
      "x-shown-user": _shown,
      ...headers
    } = original.headers()
    const answer = await from.request.post(original.url(), {
      headers: { ...headers, origin: new URL(original.url()).origin },
      data: original.postData() ?? "",
    })
    return answer
  }
  await openAs(page, "lan", "/dashboard/")
  expect(await (await send(page)).text()).toContain("role_required")
  const allowed = await send(owner)
  expect(allowed.status()).toBe(200)
  expect(await allowed.text()).not.toContain("error")
  await page.context().clearCookies()
  expect(await (await send(page)).text()).toContain("/login")
})

test("the email of a person can be selected with the mouse, and the rest of the row opens them", async ({
  page,
}) => {
  const name = await newPerson("staff", "00")
  const email = `${name}@example.test`
  await openAs(page, "chu", "/dashboard/accounts")
  await expect(
    row(page, name).getByRole("button", { name, exact: true })
  ).toBeEnabled()
  await page.evaluate(() => document.fonts.ready)
  const text = row(page, name)
    .locator("[data-slot=table-note]")
    .filter({ hasText: email })
  await text.scrollIntoViewIfNeeded()
  const box = await text.boundingBox()
  if (!box) throw new Error("No email")
  await page.mouse.move(box.x + 1, box.y + box.height / 2)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width - 1, box.y + box.height / 2, {
    steps: 8,
  })
  await page.mouse.up()
  expect(await page.evaluate(() => String(getSelection()))).toBe(email)
  await expect(page.getByRole("dialog")).toHaveCount(0)

  await page.mouse.click(box.x + box.width + 40, box.y + box.height / 2)
  await expect(page.getByRole("dialog", { name })).toBeVisible()
})

test.describe("on a phone", () => {
  test.use({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 390, height: 844 },
  })

  test("a tap on the email opens the person, as on the rest of the row", async ({
    page,
  }) => {
    const name = await newPerson("staff", "00")
    await openAs(page, "chu", "/dashboard/accounts")
    await expect(
      row(page, name).getByRole("button", { name, exact: true })
    ).toBeEnabled()
    await page.evaluate(() => document.fonts.ready)
    const text = row(page, name).locator("[data-slot=table-note]").first()
    await text.scrollIntoViewIfNeeded()
    const box = await text.boundingBox()
    if (!box) throw new Error("No email")
    await page.touchscreen.tap(box.x + 20, box.y + box.height / 2)
    await expect(page.getByRole("dialog", { name })).toBeVisible()
  })
})
