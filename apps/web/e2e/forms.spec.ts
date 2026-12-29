import { expect, test } from "@playwright/test"
import type { Page } from "@playwright/test"

import { checkElements } from "./helpers/elements"
import { newFaq } from "./helpers/faqs"
import { holdRequests, holdScripts } from "./helpers/hold-requests"
import { newPerson } from "./helpers/people"
import { recordProblems } from "./helpers/problems"
import { openAs, signIn } from "./helpers/sign-in"

async function fillChange(page: Page, current: string, next: string) {
  await page.getByLabel("Mật khẩu hiện tại").fill(current)
  await page.getByLabel("Mật khẩu mới").fill(next)
}

const blankFields = (page: Page) =>
  checkElements(
    page.locator(
      "form :is(input:not([aria-hidden=true]), textarea, [data-slot=select-trigger])"
    ),
    "fields of a form",
    (fields) =>
      fields
        .filter(
          (field) =>
            !field.textContent.trim() &&
            !(
              (field instanceof HTMLInputElement ||
                field instanceof HTMLTextAreaElement) &&
              (field.value || field.placeholder)
            )
        )
        .map((field) => field.outerHTML)
  )

test("no field is ever blank: something inside says that it is one", async ({
  page,
}) => {
  const [name, question] = [await newPerson(), await newFaq()]
  await page.goto("/login")
  expect(await blankFields(page)).toEqual([])
  await openAs(page, "chu", "/dashboard/password")
  await expect(page.getByLabel("Mật khẩu mới")).toBeVisible()
  expect(await blankFields(page)).toEqual([])
  for (const [path, opener, item] of [
    ["accounts", "Thêm người", ""],
    ["accounts", `Việc với ${name}`, "Sửa"],
    ["accounts", `Việc với ${name}`, "Đặt lại mật khẩu"],
    ["faqs", "Thêm câu hỏi", ""],
    ["faqs", `Việc với “${question}”`, "Sửa"],
  ] as const) {
    // oxlint-disable-next-line no-await-in-loop -- one tab opens one form after the other
    await page.goto(`/dashboard/${path}`)
    // oxlint-disable-next-line no-await-in-loop -- one tab opens one form after the other
    await page.getByRole("button", { name: opener }).click()
    if (item) {
      // oxlint-disable-next-line no-await-in-loop -- one tab opens one form after the other
      await page.getByRole("menuitem", { name: item, exact: true }).click()
    }
    // oxlint-disable-next-line no-await-in-loop -- one tab opens one form after the other
    await expect(page.getByRole("dialog")).toBeVisible()
    // oxlint-disable-next-line no-await-in-loop -- one tab opens one form after the other
    expect.soft(await blankFields(page), `${opener} ${item}`).toEqual([])
  }
})

test("/dashboard/password explains a wrong value and follows the correction", async ({
  page,
}) => {
  await openAs(page, "lan", "/dashboard/password")
  const input = page.getByLabel("Mật khẩu mới")
  const button = page.getByRole("button", { name: "Đổi mật khẩu" })
  await expect(button).toBeEnabled()

  await fillChange(page, "password", "short")
  await button.click()
  await expect(page.getByRole("alert")).toHaveText("Dùng ít nhất 12 ký tự")
  await expect(input).toBeFocused()
  await expect(input).toHaveAccessibleDescription("Dùng ít nhất 12 ký tự")
  await input.fill("long enough for it")
  await expect(page.getByRole("alert")).toHaveCount(0)
  await expect(input).not.toHaveAttribute("aria-invalid", "true")
})

test("/login explains both fields and focuses the first", async ({ page }) => {
  await page.goto("/login")
  await page.getByRole("button", { name: "Đăng nhập" }).click()
  await expect(page.getByRole("alert")).toHaveText([
    "Nhập địa chỉ email hợp lệ",
    "Hãy điền ô này",
  ])
  await expect(page.getByLabel("Email")).toBeFocused()
})

test("a password typed before the page is ready is the one saved", async ({
  page,
}) => {
  const name = await newPerson()
  await openAs(page, name, "/dashboard/password")
  const release = await holdScripts(page)
  await page.goto("/dashboard/password", { waitUntil: "commit" })
  await fillChange(page, "password", "typed very early")
  const save = page.getByRole("button", { name: "Đổi mật khẩu" })
  await expect(save).toBeDisabled()
  release()
  await save.click()
  await expect(page.getByText("Đã đổi mật khẩu")).toBeVisible()
  await expect(page.getByLabel("Mật khẩu mới")).toHaveValue("")
  await expect(page.getByRole("main").getByRole("alert")).toHaveCount(0)
})

test("a save goes on until the new name has arrived", async ({ page }) => {
  const name = await newPerson()
  await openAs(page, "chu", "/dashboard/accounts")
  await page.getByRole("button", { name: `Việc với ${name}` }).click()
  await page.getByRole("menuitem", { name: "Sửa" }).click()
  const dialog = page.getByRole("dialog", { name })
  const save = dialog.getByRole("button", { name: "Lưu" })
  await expect(save).toBeEnabled()
  const release = await holdRequests(page, "**/_serverFn/**", "GET")
  const reload = page.waitForRequest((request) => request.method() === "GET")
  await dialog.getByLabel("Tên").fill(`${name} new`)
  await save.click()
  await reload
  await expect(save).toBeDisabled()
  release()
  await expect(dialog).toBeHidden()
  await expect(page.getByText(`${name} new`)).toBeVisible()
})

test("credentials filled before the page is ready sign the user in", async ({
  page,
}) => {
  const release = await holdScripts(page)
  await page.goto("/login?redirect=/dashboard/password", {
    waitUntil: "commit",
  })
  await page.getByLabel("Email").fill("lan@example.test")
  await page.getByLabel("Mật khẩu", { exact: true }).fill("password")
  release()
  await page.getByRole("button", { name: "Đăng nhập" }).click()
  await expect(page).toHaveURL("/dashboard/password")
})

test("a wrong password keeps the form and says so", async ({ page }) => {
  await page.goto("/login")
  await signIn(page, "lan", "wrong")
  await expect(page.getByRole("alert")).toHaveText(
    "Email hoặc mật khẩu không đúng."
  )
  await expect(page.getByLabel("Email")).toHaveValue("lan@example.test")
})

test("/dashboard/password confirms a save with a toast that can be closed", async ({
  page,
}) => {
  await openAs(page, await newPerson(), "/dashboard/password")
  const problems = recordProblems(page)
  await fillChange(page, "password", "long enough for it")
  await page.getByRole("button", { name: "Đổi mật khẩu" }).click()
  const toasts = page.getByRole("region", { name: "Thông báo" })
  await toasts.getByRole("dialog", { name: "Đã đổi mật khẩu" }).hover()
  await toasts.getByRole("button", { name: "Đóng thông báo" }).click()
  await expect(toasts.getByRole("dialog")).toHaveCount(0)
  expect(problems).toEqual([])
})

test("a failed save stays next to the form, and the next try replaces it", async ({
  page,
}) => {
  await openAs(page, "lan", "/dashboard/password")
  await page.route("**/_serverFn/**", (route) => route.abort())
  await fillChange(page, "password", "long enough for it")
  const save = page.getByRole("button", { name: "Đổi mật khẩu" })
  await save.click()
  const failure = page.getByRole("main").getByRole("alert")
  await expect(failure).toHaveText(/^Máy chủ không phản hồi/)
  await expect(
    page.getByRole("dialog", { name: "Đã đổi mật khẩu" })
  ).toHaveCount(0)

  await fillChange(page, "password", "short")
  await save.click()
  await expect(page.getByText(/^Máy chủ không phản hồi/)).toHaveCount(0)
  await expect(failure).toHaveText("Dùng ít nhất 12 ký tự")
})

test("the sign-in replaces the message of the last failure", async ({
  page,
}) => {
  await page.goto("/login")
  await signIn(page, "lan", "wrong")
  const failure = page.getByText("Email hoặc mật khẩu không đúng.")
  await expect(failure).toBeVisible()
  await page.getByLabel("Email").fill("not an address")
  await page.getByRole("button", { name: "Đăng nhập" }).click()
  await expect(page.getByLabel("Email")).toHaveAttribute("aria-invalid", "true")
  await expect(failure).toHaveCount(0)
})
