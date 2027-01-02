// @vitest-environment node
import { createServer } from "node:http"
import type { Server } from "node:http"
import { connect } from "node:net"
import { H3, proxyRequest, serve } from "nitro/h3"
import { afterAll, beforeAll, expect, test } from "vite-plus/test"

let dashboard: Server
let web: ReturnType<typeof serve>
let port: number

beforeAll(async () => {
  dashboard = createServer((request, response) => {
    response.statusCode = Number(request.url?.slice(1))
    response.end()
  })
  await new Promise<void>((resolve) => {
    dashboard.listen(0, "127.0.0.1", resolve)
  })
  const address = dashboard.address()
  if (address === null || typeof address === "string") {
    throw new Error("Expected a port")
  }
  const app = new H3().all("/**", (event) =>
    proxyRequest(event, `http://127.0.0.1:${address.port}${event.url.pathname}`)
  )
  web = serve(app, { port: 0, hostname: "127.0.0.1", silent: true })
  await web.ready()
  port = Number(new URL(web.url ?? "").port)
})

afterAll(async () => {
  await web.close(true)
  dashboard.closeAllConnections()
  dashboard.close()
})

function open() {
  const socket = connect(port, "127.0.0.1")
  let text = ""
  socket.on("data", (chunk) => (text += chunk.toString("latin1")))
  socket.on("error", () => {})
  return {
    socket,
    answer: async () => {
      await expect.poll(() => text, { timeout: 2000 }).toContain("\r\n\r\n")
      const head = text
      text = ""
      return head
    },
  }
}

const post = (path: string, length: number) =>
  `POST ${path} HTTP/1.1\r\nHost: web\r\nContent-Length: ${length}\r\n\r\n`

test.each([401, 403, 413, 503])(
  "after a %i that came before the end of the body, the connection still answers",
  async (status) => {
    const { socket, answer } = open()
    socket.write(post(`/${status}`, 5_000_000))
    socket.write(Buffer.alloc(5_000_000))
    expect(await answer()).toContain(`HTTP/1.1 ${status}`)

    socket.write("GET /200 HTTP/1.1\r\nHost: web\r\n\r\n")
    expect(await answer()).toContain("HTTP/1.1 200")
    socket.destroy()
  }
)

test("a body whose rest comes after the answer leaves the connection usable", async () => {
  const { socket, answer } = open()
  const part = Buffer.alloc(1_000_000)
  socket.write(post("/413", 2 * part.length))
  socket.write(part)
  expect(await answer()).toContain("HTTP/1.1 413")

  socket.write(part)
  socket.write("GET /200 HTTP/1.1\r\nHost: web\r\n\r\n")
  expect(await answer()).toContain("HTTP/1.1 200")
  socket.destroy()
})

test("a 408 closes the connection, because the rest of the body never comes", async () => {
  const { socket, answer } = open()
  socket.write(post("/408", 1000))
  socket.write("only a part")
  const head = await answer()
  expect(head).toContain("HTTP/1.1 408")
  expect(head.toLowerCase()).toContain("connection: close")
  socket.destroy()
})
