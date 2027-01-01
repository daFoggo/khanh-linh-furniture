import type { PhotoStore } from "@workspace/db/photo-store"
import type { ShareSource } from "@workspace/db/share-source"
import sharp from "sharp"
import { expect, test, vi } from "vite-plus/test"

import { drawShareImage } from "../draw-share-image.server"

const id = "0123456789abcdef0123456789abcdef"
const red = { r: 255, g: 0, b: 0, alpha: 1 }
const blue = { r: 0, g: 0, b: 255, alpha: 1 }
const clear = { r: 0, g: 0, b: 0, alpha: 0 }

const paint = (width: number, height: number, background: typeof red) =>
  sharp({ create: { width, height, channels: 4, background } })

const source = (change: Partial<ShareSource>): ShareSource => ({
  path: "/anh/chia-se/san-pham/sofa-0a1b2c3d.jpg",
  photo: { id },
  size: { width: 1000, height: 1000, transparent: true },
  tint: "sky",
  shape: "circle",
  ...change,
})

async function look(drawn: ShareSource, photo: Buffer) {
  const readPhoto = vi.fn<PhotoStore["readPhoto"]>(
    async () => new Uint8Array(photo)
  )
  const bytes = await drawShareImage(drawn, readPhoto)
  const { data, info } = await sharp(bytes)
    .raw()
    .toBuffer({ resolveWithObject: true })
  const at = (x: number, y: number) => {
    const start = (y * info.width + x) * info.channels
    const [r = 0, g = 0, b = 0] = data.subarray(start, start + 3)
    if (r > 200 && g < 90 && b < 90) return "red"
    if (b > 200 && r < 90 && g < 90) return "blue"
    return r < 200 ? "shape" : "ground"
  }
  return { at, info, readPhoto }
}

const cutout = () =>
  paint(1000, 1000, clear)
    .composite([
      {
        input: {
          create: { width: 200, height: 400, channels: 4, background: red },
        },
        left: 400,
        top: 300,
      },
    ])
    .webp()
    .toBuffer()

const box = { x: 400, y: 300, width: 200, height: 400 }

test("a product stands whole on the shape of its kind, with air around it", async () => {
  const { at, info } = await look(
    source({ photo: { id, box } }),
    await cutout()
  )
  expect([info.width, info.height]).toEqual([1200, 630])
  expect(at(600, 315)).toBe("red")
  expect(at(600, 30)).not.toBe("red")
  expect(at(600, 605)).not.toBe("red")
  expect(at(420, 315)).toBe("shape")
  expect(at(100, 315)).toBe("ground")
  expect(at(600, 5)).toBe("ground")
})

test("nothing shows through a product that was cut out badly", async () => {
  const faint = await sharp(await cutout())
    .ensureAlpha(1)
    .linear([1, 1, 1, 0.6], [0, 0, 0, 0])
    .webp()
    .toBuffer()
  const { at } = await look(source({ photo: { id, box } }), faint)
  expect(at(420, 315)).toBe("ground")
})

test("a lamp hangs from the top edge", async () => {
  const lamp = source({ photo: { id, box }, hanging: true })
  const { at } = await look(lamp, await cutout())
  expect(at(600, 3)).toBe("red")
  expect(at(600, 560)).not.toBe("red")
})

test("a kind without a shape still has one", async () => {
  const plain = source({ photo: { id, box }, tint: null, shape: null })
  const { info } = await look(plain, await cutout())
  expect(info.height).toBe(630)
})

test("a real photo fills the image and is cut at its focus", async () => {
  const halves = await paint(800, 1600, red)
    .composite([
      {
        input: {
          create: { width: 800, height: 800, channels: 4, background: blue },
        },
        left: 0,
        top: 800,
      },
    ])
    .webp()
    .toBuffer()
  const size = { width: 800, height: 1600, transparent: false }
  const seenAt = async (focusY: number) => {
    const { at } = await look(source({ photo: { id, focusY }, size }), halves)
    return [at(2, 2), at(1197, 627)]
  }
  expect(await seenAt(0)).toEqual(["red", "red"])
  expect(await seenAt(100)).toEqual(["blue", "blue"])
})

test("reads the smallest file that is sharp enough", async () => {
  const size = { width: 2400, height: 1600, transparent: false }
  const { readPhoto } = await look(
    source({ size }),
    await paint(1200, 800, red).webp().toBuffer()
  )
  expect(readPhoto).toHaveBeenCalledWith(`${id}-1200.webp`)
})

test("a photo without its file is not drawn", async () => {
  expect(await drawShareImage(source({}), async () => null)).toBeUndefined()
})
