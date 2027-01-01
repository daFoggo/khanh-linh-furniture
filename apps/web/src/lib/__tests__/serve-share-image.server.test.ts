import type { SharePath } from "@workspace/db/photo-sizes"
import { expect, test, vi } from "vite-plus/test"

import { serveShareImages } from "../serve-share-image.server"

const origin = "https://shop.example"
const fileOf = (slug: string) => `${slug}-0a1b2c3d.jpg`
const pathOf = (slug: string): SharePath =>
  `/anh/chia-se/san-pham/${slug}-0a1b2c3d.jpg`

type Parts = Parameters<typeof serveShareImages<{ path: SharePath }>>[0]

function setUp(
  draw = async (): Promise<Uint8Array | undefined> => new Uint8Array([1, 2])
) {
  const readSource = vi.fn<Parts["readSource"]>(async (_kind, slug) =>
    slug === "khong-co" ? undefined : { path: pathOf(slug) }
  )
  const drawing = vi.fn<Parts["draw"]>(draw)
  const serve = serveShareImages({ readSource, draw: drawing })
  const get = (slug: string, method: "GET" | "HEAD" = "GET") =>
    serve("san-pham", fileOf(slug), method, origin + pathOf(slug))
  return { readSource, drawing, serve, get }
}

test("answers the drawn image, which a browser may keep for good", async () => {
  const { get } = setUp()
  const answer = await get("sofa-may")
  expect(answer.status).toBe(200)
  expect(answer.headers.get("Content-Type")).toBe("image/jpeg")
  expect(answer.headers.get("Content-Length")).toBe("2")
  expect(answer.headers.get("Cache-Control")).toBe(
    "public, max-age=31536000, immutable"
  )
  expect([...new Uint8Array(await answer.arrayBuffer())]).toEqual([1, 2])
})

test("HEAD answers the same without drawing", async () => {
  const { get, drawing } = setUp()
  const answer = await get("sofa-may", "HEAD")
  expect(answer.status).toBe(200)
  expect(answer.headers.get("Content-Type")).toBe("image/jpeg")
  expect(drawing).not.toHaveBeenCalled()
})

test.each([
  ["san-pham", "sofa-may.jpg"],
  ["san-pham", "sofa-may-0a1b2c3d.png"],
  ["san-pham", "sofa-may-0a1b2c3.jpg"],
  ["san-pham", "sofa-may-0A1B2C3D.jpg"],
  ["san-pham", "-0a1b2c3d.jpg"],
  ["san-pham", "../sofa-0a1b2c3d.jpg"],
  ["khac", fileOf("sofa-may")],
  ["toString", fileOf("sofa-may")],
])("answers 404 for %s/%s without asking the database", async (kind, file) => {
  const { serve, readSource } = setUp()
  const answer = await serve(kind, file, "GET", `${origin}/anh`)
  expect(answer.status).toBe(404)
  expect(readSource).not.toHaveBeenCalled()
})

test.each(["?", "?a=1"])(
  "answers 404 for an address with %j",
  async (query) => {
    const { serve, readSource } = setUp()
    const url = origin + pathOf("sofa-may") + query
    const answer = await serve("san-pham", fileOf("sofa-may"), "GET", url)
    expect(answer.status).toBe(404)
    expect(readSource).not.toHaveBeenCalled()
  }
)

test("answers 404 for a page that is not shown, and for a photo without its file", async () => {
  expect((await setUp().get("khong-co")).status).toBe(404)
  const lost = await setUp(async () => undefined).get("sofa-may")
  expect(lost.status).toBe(404)
  expect(lost.headers.get("Cache-Control")).toBe("no-store")
})

test("an old version leads to the right one without drawing", async () => {
  const { serve, drawing } = setUp()
  const old = "sofa-may-ffffffff.jpg"
  const answer = await serve("san-pham", old, "GET", `${origin}/anh/${old}`)
  expect(answer.status).toBe(302)
  expect(answer.headers.get("Location")).toBe(pathOf("sofa-may"))
  expect(answer.headers.get("Cache-Control")).toBe("no-store")
  expect(drawing).not.toHaveBeenCalled()
})

test("draws one at a time, lets four wait and sends the sixth away", async () => {
  const ends: (() => void)[] = []
  let running = 0
  let most = 0
  const { get, drawing } = setUp(async () => {
    running += 1
    most = Math.max(most, running)
    await new Promise<void>((resolve) => ends.push(resolve))
    running -= 1
    return new Uint8Array([1])
  })
  const kept = ["a", "b", "c", "d", "e"].map((slug) => get(slug))
  const shared = get("a")
  const refused = await get("f")
  expect(refused.status).toBe(503)
  expect(refused.headers.get("Cache-Control")).toBe("no-store")
  expect(refused.headers.get("Retry-After")).toBe("5")
  for (let done = 0; done < 5; done += 1) {
    // oxlint-disable-next-line no-await-in-loop -- one drawing after the other
    await vi.waitFor(() => expect(ends).toHaveLength(done + 1))
    ends[done]?.()
  }
  const answers = await Promise.all([...kept, shared])
  expect(answers.map(({ status }) => status)).toEqual([
    200, 200, 200, 200, 200, 200,
  ])
  expect(drawing).toHaveBeenCalledTimes(5)
  expect(most).toBe(1)
})

test("a drawing that fails does not stop the next one", async () => {
  const draw = vi
    .fn<() => Promise<Uint8Array | undefined>>()
    .mockRejectedValueOnce(new Error("broken photo"))
    .mockResolvedValue(new Uint8Array([1]))
  const { get } = setUp(draw)
  await expect(get("sofa-may")).rejects.toThrow("broken photo")
  expect((await get("sofa-may")).status).toBe(200)
})
