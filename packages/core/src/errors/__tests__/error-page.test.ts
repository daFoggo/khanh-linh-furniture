import { readFile } from "node:fs/promises"

import { expect, test } from "vite-plus/test"

import { errorPage, wantsPage } from "../error-page"

const texts = {
  title: "Đã có lỗi xảy ra",
  text: "Đây là lỗi của hệ thống. Hãy đợi một lát rồi thử lại.",
  badUrlTitle: "Địa chỉ trang không hợp lệ",
  badUrlText: "Hãy kiểm tra lại địa chỉ hoặc về trang chủ.",
  notFoundTitle: "Không tìm thấy trang",
  notFoundText: "Trang này không tồn tại hoặc đã bị xóa.",
  reference: "Mã tham chiếu:",
  retry: "Thử lại",
  home: "Về trang chủ",
}

const open = (path: string, headers: Record<string, string> = {}) =>
  new Request(`https://app.test${path}`, { headers })
const read = (status = 500, homeHref = "/") =>
  errorPage({ status, homeHref, texts }).text()

test("only a request that accepts HTML gets a page", () => {
  expect(wantsPage(open("/", { Accept: "text/html,*/*;q=0.8" }))).toBe(true)
  expect(wantsPage(open("/", { Accept: "*/*" }))).toBe(false)
  expect(wantsPage(open("/"))).toBe(false)
})

test("has its own policy, is not kept and names the request", () => {
  const { status, headers } = errorPage({
    status: 500,
    requestId: "one",
    homeHref: "/",
    texts,
  })
  expect(status).toBe(500)
  expect(headers.get("Content-Type")).toBe("text/html; charset=utf-8")
  expect(headers.get("Cache-Control")).toBe("no-store")
  expect(headers.get("X-Request-Id")).toBe("one")
  expect(headers.get("Content-Security-Policy")).toMatch(
    /^default-src 'none'; style-src 'nonce-[\w+/=]+'; img-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'$/
  )
})

test.each([
  [500, "/", "Đã có lỗi xảy ra", texts.text],
  [500, "/dashboard", "Đã có lỗi xảy ra", texts.text],
  [400, "/", "Địa chỉ trang không hợp lệ", texts.badUrlText],
  [404, "/", "Không tìm thấy trang", texts.notFoundText],
])("status %d leads to %s in Vietnamese", async (status, home, title, text) => {
  const html = await read(status, home)
  expect(html).toContain('<html lang="vi"')
  expect(html).toContain(`<title>${title}</title>`)
  expect(html).toContain(`<h1>${title}</h1>`)
  expect(html).toContain(`<p>${text}</p>`)
  expect(html).toContain(`href="${home}"`)
})

test("offers another try only where it can help", async () => {
  expect(await read(500)).toContain(">Thử lại<")
  expect(await read(400)).not.toContain("Thử lại")
  expect(await read(404)).not.toContain("Thử lại")
})

test("shows a reference only when there is one", async () => {
  expect(await read()).not.toContain("Mã tham chiếu")
  const page = errorPage({
    status: 500,
    requestId: "one",
    homeHref: "/",
    texts,
  })
  expect(await page.text()).toContain("Mã tham chiếu: <code>one</code>")
})

test("has the colors of the app", async () => {
  const html = await read()
  const css = await readFile("../ui/src/styles/globals.css", "utf8")
  const palette = await readFile(
    "../ui/node_modules/tailwindcss/theme.css",
    "utf8"
  )
  for (const [name, property] of [
    ["background", "background"],
    ["foreground", "color"],
    ["muted-foreground", "color"],
    ["primary", "background"],
    ["primary-foreground", "color"],
    ["primary-hover", "background"],
    ["primary", "outline-color"],
  ]) {
    const role = new RegExp(` --${name}: var\\((.+)\\);`).exec(css)?.[1]
    const value = new RegExp(` ${role}: (.+);`).exec(palette)?.[1]
    expect(value).toBeTruthy()
    expect(html).toContain(`  ${property}: ${value};`)
  }
})
