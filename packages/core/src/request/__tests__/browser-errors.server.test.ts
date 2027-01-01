import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test"

import { createBrowserErrorHandler } from "../browser-errors.server"

let receiveBrowserError = createBrowserErrorHandler()

const output = vi.spyOn(console, "error").mockReturnValue()
beforeEach(() => {
  receiveBrowserError = createBrowserErrorHandler()
  vi.useFakeTimers()
})
afterEach(() => {
  vi.advanceTimersByTime(60_000)
  vi.useRealTimers()
  output.mockClear()
})

const report = { name: "TypeError", message: "boom", stack: "at x", path: "/a" }
function send(body: unknown, headers: Record<string, string> = {}) {
  const text = JSON.stringify(body)
  return receiveBrowserError(
    new Request("https://app.test/api/browser-errors", {
      method: "POST",
      headers: {
        "Sec-Fetch-Site": "same-origin",
        "Content-Length": String(text.length),
        ...headers,
      },
      body: text,
    })
  )
}
const lines = () => output.mock.calls.map(([line]) => JSON.parse(String(line)))

test("writes the error of a page", async () => {
  expect((await send(report)).status).toBe(204)
  expect(lines()).toMatchObject([{ kind: "browser", ...report }])
})

test("hides the text that a SyntaxError quotes", async () => {
  const message = `Unexpected token 'l', "lan@exampl"...`
  await send({
    ...report,
    name: "SyntaxError",
    message,
    stack: `SyntaxError: ${message} at x`,
  })
  expect(lines()).toMatchObject([{ name: "SyntaxError" }])
  expect(output.mock.calls.join()).not.toContain("lan@")
})

test.each([
  [403, report, { "Sec-Fetch-Site": "cross-site" }],
  [413, report, { "Content-Length": "16001" }],
  [400, { ...report, message: "x".repeat(501) }, {}],
  [400, { ...report, path: "https://evil.test/" }, {}],
  [400, "text", {}],
])("answers %d and writes nothing", async (status, body, headers) => {
  expect((await send(body, headers)).status).toBe(status)
  expect(output).not.toHaveBeenCalled()
})

test("accepts a report without Content-Length and refuses one that exceeds 16 KB", async () => {
  const withoutLength = new Request("https://app.test/api/browser-errors", {
    method: "POST",
    headers: { "Sec-Fetch-Site": "same-origin" },
    body: JSON.stringify(report),
  })
  expect((await receiveBrowserError(withoutLength)).status).toBe(204)
  expect(lines()).toMatchObject([{ kind: "browser", ...report }])

  output.mockClear()
  let pulledBytes = 0
  let cancelled = false
  const huge = new ReadableStream<Uint8Array>({
    pull(controller) {
      if (pulledBytes >= 100_000) {
        controller.close()
        return
      }
      pulledBytes += 4000
      controller.enqueue(new Uint8Array(4000))
    },
    cancel() {
      cancelled = true
    },
  })
  const init: RequestInit & { duplex: "half" } = {
    method: "POST",
    headers: { "Sec-Fetch-Site": "same-origin" },
    body: huge,
    duplex: "half",
  }
  const streamed = new Request("https://app.test/api/browser-errors", init)
  expect((await receiveBrowserError(streamed)).status).toBe(413)
  expect(cancelled).toBe(false)
  expect(pulledBytes).toBe(100_000)
  expect(output).not.toHaveBeenCalled()

  const empty = new Request("https://app.test/api/browser-errors", {
    method: "POST",
    headers: { "Sec-Fetch-Site": "same-origin" },
    body: "",
  })
  expect((await receiveBrowserError(empty)).status).toBe(400)
  expect(output).not.toHaveBeenCalled()
})

test("writes at most 60 a minute", async () => {
  await Promise.all(Array.from({ length: 60 }, () => send(report)))
  expect((await send(report)).status).toBe(429)
  expect(output).toHaveBeenCalledTimes(60)
  vi.advanceTimersByTime(60_000)
  expect((await send(report)).status).toBe(204)
})

test("writes at most 300 a day", async () => {
  vi.setSystemTime("2027-01-02T00:00:00Z")
  for (let minute = 0; minute < 5; minute += 1) {
    // oxlint-disable-next-line no-await-in-loop -- one minute after the other
    await Promise.all(Array.from({ length: 60 }, () => send(report)))
    vi.advanceTimersByTime(60_000)
  }
  expect(output).toHaveBeenCalledTimes(300)
  expect((await send(report)).status).toBe(429)
  expect(output).toHaveBeenCalledTimes(300)
  vi.setSystemTime("2027-01-03T00:00:00Z")
  expect((await send(report)).status).toBe(204)
})
