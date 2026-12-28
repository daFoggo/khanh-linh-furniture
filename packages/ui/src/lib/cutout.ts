import type { CSSProperties } from "react"

type Size = { width: number; height: number }
type Frame = Size & { x: number; y: number }

const percent = (part: number, whole: number) => `${(part / whole) * 100}%`

/* The frame is in thousandths of the photo, so its ratio on the screen needs the real size of the photo too. */
export function cutoutBox(frame: Frame, image: Size) {
  return {
    frame: {
      aspectRatio: (image.width * frame.width) / (image.height * frame.height),
    },
    image: {
      width: percent(1000, frame.width),
      height: percent(1000, frame.height),
      left: percent(-frame.x, frame.width),
      top: percent(-frame.y, frame.height),
    },
  } satisfies { frame: CSSProperties; image: CSSProperties }
}
