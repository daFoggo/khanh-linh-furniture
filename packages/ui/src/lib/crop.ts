export type CropBox = { x: number; y: number; width: number; height: number }

export type CropCorner = "nw" | "ne" | "sw" | "se"

export const MIN_CROP_SIZE = 50

const roundInt = (value: number, fallback: number) =>
  Number.isFinite(value) ? Math.round(value) : fallback

export function clampCrop(box: CropBox): CropBox {
  const xInput = Math.max(0, roundInt(box.x, 0))
  const yInput = Math.max(0, roundInt(box.y, 0))
  const width = Math.min(
    1000,
    Math.max(MIN_CROP_SIZE, roundInt(box.width, 1000 - xInput))
  )
  const height = Math.min(
    1000,
    Math.max(MIN_CROP_SIZE, roundInt(box.height, 1000 - yInput))
  )
  const x = Math.min(1000 - width, xInput)
  const y = Math.min(1000 - height, yInput)
  return { x, y, width, height }
}

export function moveCrop(box: CropBox, dx: number, dy: number): CropBox {
  const safe = clampCrop(box)
  const x = Math.min(1000 - safe.width, Math.max(0, safe.x + roundInt(dx, 0)))
  const y = Math.min(1000 - safe.height, Math.max(0, safe.y + roundInt(dy, 0)))
  return { x, y, width: safe.width, height: safe.height }
}

export function resizeCrop(
  box: CropBox,
  corner: CropCorner,
  dx: number,
  dy: number
): CropBox {
  const safe = clampCrop(box)
  const right = safe.x + safe.width
  const bottom = safe.y + safe.height
  const stepX = roundInt(dx, 0)
  const stepY = roundInt(dy, 0)

  let nextLeft = safe.x
  let nextTop = safe.y
  let nextRight = right
  let nextBottom = bottom

  if (corner === "nw" || corner === "sw") {
    nextLeft = Math.min(right - MIN_CROP_SIZE, Math.max(0, safe.x + stepX))
  } else {
    nextRight = Math.max(safe.x + MIN_CROP_SIZE, Math.min(1000, right + stepX))
  }

  if (corner === "nw" || corner === "ne") {
    nextTop = Math.min(bottom - MIN_CROP_SIZE, Math.max(0, safe.y + stepY))
  } else {
    nextBottom = Math.max(
      safe.y + MIN_CROP_SIZE,
      Math.min(1000, bottom + stepY)
    )
  }

  return {
    x: nextLeft,
    y: nextTop,
    width: nextRight - nextLeft,
    height: nextBottom - nextTop,
  }
}
