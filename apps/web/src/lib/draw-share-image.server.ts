import {
  photoFile,
  photoWidths,
  shareSize as canvas,
} from "@workspace/db/photo-sizes"
import type { PhotoStore } from "@workspace/db/photo-store"
import type { ShareSource } from "@workspace/db/share-source"
import styles from "@workspace/ui/globals.css?raw"
import sharp from "sharp"

sharp.concurrency(1)
sharp.cache(false)

const grounds = {
  sky: ["#dff2fe", "#b8e6fe"],
  blush: ["#ffe2e2", "#ffc9c9"],
  butter: ["#fef3c6", "#fee685"],
  leaf: ["#dcfce7", "#b9f8cf"],
  none: ["#f4f4f5", "#e4e4e7"],
} as const
const isTint = (tint: string): tint is keyof typeof grounds => tint in grounds

const shapeSize = 570
const room = { width: 960, height: 480 }
const floor = 560

const place = (percent: string | undefined, side: number) =>
  ((side - shapeSize) / 2 + (Number(percent) * shapeSize) / 100).toFixed(1)

function shapePoints(name: string) {
  const [, list = ""] =
    new RegExp(`--shape-${name}: polygon\\(([^)]*)\\)`).exec(styles) ?? []
  return [...list.matchAll(/([\d.-]+)% ([\d.-]+)%/g)]
    .map(([, x, y]) => `${place(x, canvas.width)},${place(y, canvas.height)}`)
    .join(" ")
}

async function isFaint(cutout: Buffer) {
  const alpha = await sharp(cutout)
    .ensureAlpha()
    .extractChannel("alpha")
    .raw()
    .toBuffer()
  let seen = 0
  let faint = 0
  for (const value of alpha) {
    if (value < 30) continue
    seen += 1
    if (value < 225) faint += 1
  }
  return faint * 2 > seen
}

function drawGround(
  { tint, shape }: Pick<ShareSource, "tint" | "shape">,
  hasShape: boolean
) {
  const [pale, deep] = grounds[tint && isTint(tint) ? tint : "none"]
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${canvas.width}" height="${canvas.height}"><rect width="100%" height="100%" fill="${pale}"/>${hasShape ? `<polygon fill="${deep}" points="${shapePoints(shape ?? "cookie4")}"/>` : ""}</svg>`
  )
}

export async function drawShareImage(
  { photo, size, tint, shape, hanging }: ShareSource,
  readPhoto: PhotoStore["readPhoto"]
) {
  const box = photo.box ?? { x: 0, y: 0, width: 1000, height: 1000 }
  const seen = {
    width: (size.width * box.width) / 1000,
    height: (size.height * box.height) / 1000,
  }
  const scale = size.transparent
    ? Math.min(room.width / seen.width, room.height / seen.height)
    : Math.max(canvas.width / seen.width, canvas.height / seen.height)
  const widths = photoWidths(size.width)
  const stored =
    widths.find((width) => width >= size.width * scale) ?? widths.at(-1)
  const bytes = stored && (await readPhoto(photoFile(photo.id, stored)))
  if (!bytes) return undefined

  const { width, height } = await sharp(bytes).metadata()
  const left = Math.floor((box.x * width) / 1000)
  const top = Math.floor((box.y * height) / 1000)
  const fitted = {
    width: Math.round(seen.width * scale),
    height: Math.round(seen.height * scale),
  }
  const cut = sharp(bytes)
    .extract({
      left,
      top,
      width: Math.min(width - left, Math.ceil((box.width * width) / 1000)),
      height: Math.min(height - top, Math.ceil((box.height * height) / 1000)),
    })
    .resize({ ...fitted, fit: "fill" })
  const jpeg = { quality: 82, mozjpeg: true }

  if (!size.transparent) {
    const { focusX = 50, focusY = 50 } = photo
    return cut
      .extract({
        ...canvas,
        left: Math.round(((fitted.width - canvas.width) * focusX) / 100),
        top: Math.round(((fitted.height - canvas.height) * focusY) / 100),
      })
      .jpeg(jpeg)
      .toBuffer()
  }
  const standing = Math.round(
    Math.min(floor, (canvas.height + fitted.height) / 2 + 40) - fitted.height
  )
  const input = await cut.webp({ lossless: true, effort: 0 }).toBuffer()
  return sharp(drawGround({ tint, shape }, !(await isFaint(input))))
    .composite([
      {
        input,
        left: Math.round((canvas.width - fitted.width) / 2),
        top: hanging ? 0 : standing,
      },
    ])
    .flatten()
    .jpeg(jpeg)
    .toBuffer()
}
