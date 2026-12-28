import { expect, test } from "@playwright/test"
import type { Page } from "@playwright/test"

import { holdRequests, holdScripts } from "./helpers/hold-requests"
import { newPerson } from "./helpers/people"
import { recordProblems } from "./helpers/problems"
import { openAs, signIn } from "./helpers/sign-in"

async function fillChange(page: Page, current: string, next: string) {
  await page.getByLabel(/^(Current password|Mật khẩu hiện tại)$/).fill(current)
  await page.getByLabel(/^(New password|Mật khẩu mới)$/).fill(next)
}

for (const { path, name, save, tooShort } of [
  {
    path: "/dashboard/password",
    name: "New password",
    save: "Change password",
    tooShort: "Use at least 12 characters",
  },
  {
    path: "/dashboard/vi/password",
    name: "Mật khẩu mới",
    save: "Đổi mật khẩu",
    tooShort: "Dùng ít nhất 12 ký tự",
  },
]) {
  test(`${path} explains a wrong value and follows the correction`, async ({
    page,
  }) => {
    await openAs(page, "lan", path)
    const input = page.getByLabel(name)
    const button = page.getByRole("button", { name: save })
    await expect(button).toBeEnabled()

    await fillChange(page, "password", "short")
    await button.click()
    await expect(page.getByRole("alert")).toHaveText(tooShort)
    await expect(input).toBeFocused()
    await expect(input).toHaveAccessibleDescription(tooShort)
    await input.fill("long enough for it")
    await expect(page.getByRole("alert")).toHaveCount(0)
    await expect(input).not.toHaveAttribute("aria-invalid", "true")
  })
}

for (const { path, submit, messages } of [
  {
    path: "/login",
    submit: "Sign in",
    messages: ["Enter a valid email address", "Fill in this field"],
  },
  {
    path: "/vi/login",
    submit: "Đăng nhập",
    messages: ["Nhập địa chỉ email hợp lệ", "Hãy điền ô này"],
  },
]) {
  test(`${path} explains both fields and focuses the first`, async ({
    page,
  }) => {
    await page.goto(path)
    await page.getByRole("button", { name: submit }).click()
    await expect(page.getByRole("alert")).toHaveText(messages)
    await expect(page.getByLabel("Email")).toBeFocused()
  })
}

test("a password typed before the page is ready is the one saved", async ({
  page,
}) => {
  const name = await newPerson()
  await openAs(page, name, "/dashboard/password")
  const release = await holdScripts(page)
  await page.goto("/dashboard/password", { waitUntil: "commit" })
  await fillChange(page, "password", "typed very early")
  const save = page.getByRole("button", { name: "Change password" })
  await expect(save).toBeDisabled()
  release()
  await save.click()
  await expect(page.getByText("Password changed")).toBeVisible()
  await expect(page.getByLabel("New password")).toHaveValue("")
  await expect(page.getByRole("main").getByRole("alert")).toHaveCount(0)
})

test("a save goes on until the new name has arrived", async ({ page }) => {
  const name = await newPerson()
  await openAs(page, "chu", "/dashboard/accounts")
  await page.getByRole("button", { name: `Actions for ${name}` }).click()
  await page.getByRole("menuitem", { name: "Edit" }).click()
  const dialog = page.getByRole("dialog", { name })
  const save = dialog.getByRole("button", { name: "Save" })
  await expect(save).toBeEnabled()
  const release = await holdRequests(page, "**/_serverFn/**", "GET")
  const reload = page.waitForRequest((request) => request.method() === "GET")
  await dialog.getByLabel("Name").fill(`${name} new`)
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
  await page.getByLabel("Password", { exact: true }).fill("password")
  release()
  await page.getByRole("button", { name: "Sign in" }).click()
  await expect(page).toHaveURL("/dashboard/password")
})

test("a wrong password keeps the form and says so", async ({ page }) => {
  await page.goto("/login")
  await signIn(page, "lan", "wrong")
  await expect(page.getByRole("alert")).toHaveText(
    "The email or password is wrong."
  )
  await expect(page.getByLabel("Email")).toHaveValue("lan@example.test")
})

for (const { path, save, saved, region, close } of [
  {
    path: "/dashboard/password",
    save: "Change password",
    saved: "Password changed",
    region: "Notifications",
    close: "Close notification",
  },
  {
    path: "/dashboard/vi/password",
    save: "Đổi mật khẩu",
    saved: "Đã đổi mật khẩu",
    region: "Thông báo",
    close: "Đóng thông báo",
  },
]) {
  test(`${path} confirms a save with a toast that can be closed`, async ({
    page,
  }) => {
    await openAs(page, await newPerson(), path)
    const problems = recordProblems(page)
    await fillChange(page, "password", "long enough for it")
    await page.getByRole("button", { name: save }).click()
    const toasts = page.getByRole("region", { name: region })
    await toasts.getByRole("dialog", { name: saved }).hover()
    await toasts.getByRole("button", { name: close }).click()
    await expect(toasts.getByRole("dialog")).toHaveCount(0)
    expect(problems).toEqual([])
  })
}

test("a failed save stays next to the form, and the next try replaces it", async ({
  page,
}) => {
  await openAs(page, "lan", "/dashboard/password")
  await page.route("**/_serverFn/**", (route) => route.abort())
  await fillChange(page, "password", "long enough for it")
  const save = page.getByRole("button", { name: "Change password" })
  await save.click()
  const failure = page.getByRole("main").getByRole("alert")
  await expect(failure).toHaveText(/^The service did not answer/)
  await expect(
    page.getByRole("dialog", { name: "Password changed" })
  ).toHaveCount(0)

  await fillChange(page, "password", "short")
  await save.click()
  await expect(page.getByText(/^The service did not answer/)).toHaveCount(0)
  await expect(failure).toHaveText("Use at least 12 characters")
})

test("the sign-in replaces the message of the last failure", async ({
  page,
}) => {
  await page.goto("/login")
  await signIn(page, "lan", "wrong")
  const failure = page.getByText("The email or password is wrong.")
  await expect(failure).toBeVisible()
  await page.getByLabel("Email").fill("not an address")
  await page.getByRole("button", { name: "Sign in" }).click()
  await expect(page.getByLabel("Email")).toHaveAttribute("aria-invalid", "true")
  await expect(failure).toHaveCount(0)
})
