import { randomUUID } from "node:crypto"

import { expect } from "@playwright/test"
import type { BrowserContext, Page } from "@playwright/test"

const addresses = new WeakMap<BrowserContext, string>()

export async function signIn(page: Page, name: string, password = "password") {
  const context = page.context()
  if (!addresses.has(context)) {
    const address = randomUUID()
    addresses.set(context, address)
    await context.setExtraHTTPHeaders({ "X-Address": address })
  }
  await page.getByLabel("Email").fill(`${name}@example.test`)
  await page.getByLabel("Mật khẩu", { exact: true }).fill(password)
  await page.getByRole("button", { name: "Đăng nhập" }).click()
}

export const accountMenu = (page: Page, name = /^Menu tài khoản/) =>
  page.getByRole("button", { name })

export async function openAs(page: Page, name: string, path: string) {
  await page.goto(`/login?${new URLSearchParams({ redirect: path })}`)
  await signIn(page, name)
  await expect(page).toHaveURL(path)
  if (!path.startsWith("/dashboard")) return
  const readyMenu = page.getByRole("button", {
    name: "Ẩn hoặc hiện menu",
    disabled: false,
  })
  await expect(readyMenu).toHaveCount(1)
}

export async function signOut(page: Page) {
  await accountMenu(page).click()
  await page.getByRole("menuitem", { name: "Đăng xuất" }).click()
}
