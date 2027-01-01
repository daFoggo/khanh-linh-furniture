import { EventEmitter, once } from "node:events"

import type { Page } from "@playwright/test"

export async function holdRequests(
  page: Page,
  url: string | RegExp,
  method?: string,
  action: "continue" | "abort" = "continue"
) {
  const gate = new EventEmitter()
  const released = once(gate, "release")
  await page.route(url, async (route) => {
    if (!method || route.request().method() === method) {
      await released
      if (action === "abort") {
        await route.abort()
        return
      }
    }
    await route.fallback()
  })
  return () => gate.emit("release")
}

export const holdScripts = (page: Page) => holdRequests(page, "**/assets/*.js")

export const readsOneRow = /\/_serverFn\/.*%22t%22%3A0%2C%22s%22%3A\d+/
