import { afterEach, expect, test, vi } from "vite-plus/test"

import { photoReady } from "../photo-ready"

const asked: Record<string, string>[] = []

function fakeBrowser(decode: () => Promise<void>) {
  vi.stubGlobal(
    "Image",
    class {
      sizes = ""
      srcset = ""
      #src = ""
      set src(value: string) {
        this.#src = value
        asked.push({ src: value, srcset: this.srcset, sizes: this.sizes })
      }
      get src() {
        return this.#src
      }
      decode = decode
    }
  )
}

afterEach(() => {
  asked.length = 0
  vi.unstubAllGlobals()
})

test("asks once for the same three values, and again when one differs", () => {
  fakeBrowser(() => Promise.resolve())
  const photo = { src: "/a.webp", srcSet: "/a.webp 800w", sizes: "50vw" }
  const first = photoReady(photo)
  expect(photoReady({ ...photo })).toBe(first)
  expect(photoReady({ ...photo, sizes: "100vw" })).not.toBe(first)
  expect(photoReady({ src: photo.src })).not.toBe(first)
  expect(asked).toHaveLength(3)
})

test("names the sizes before the address, or the browser takes the wrong file", () => {
  fakeBrowser(() => Promise.resolve())
  void photoReady({ src: "/b.webp", srcSet: "/b.webp 800w", sizes: "50vw" })
  expect(asked).toEqual([
    { src: "/b.webp", srcset: "/b.webp 800w", sizes: "50vw" },
  ])
})

test("a broken photo counts as ready", async () => {
  fakeBrowser(() => Promise.reject(new Error("no photo")))
  await expect(photoReady({ src: "/broken.webp" })).resolves.toBeUndefined()
})

test("the server does not wait, and remembers nothing", async () => {
  await expect(photoReady({ src: "/c.webp" })).resolves.toBeUndefined()
  fakeBrowser(() => Promise.resolve())
  void photoReady({ src: "/c.webp" })
  expect(asked).toHaveLength(1)
})
