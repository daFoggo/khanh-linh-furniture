import { expect, test } from "vite-plus/test"

import { cutoutBox } from "../cutout"

const whole = { x: 0, y: 0, width: 1000, height: 1000 }

test.each([
  ["tall", { width: 800, height: 1200 }, 2 / 3],
  ["wide", { width: 1600, height: 900 }, 16 / 9],
])(
  "a frame around a whole %s photo has the ratio of the photo",
  (_, image, ratio) => {
    const box = cutoutBox(whole, image)
    expect(box.frame.aspectRatio).toBeCloseTo(ratio, 6)
    expect(box.image).toEqual({
      width: "100%",
      height: "100%",
      left: "0%",
      top: "0%",
    })
  }
)

test.each([
  [
    "wide",
    { x: 100, y: 200, width: 500, height: 400 },
    { width: 1600, height: 900 },
    800 / 360,
    { width: "200%", height: "250%", left: "-20%", top: "-50%" },
  ],
  [
    "tall",
    { x: 250, y: 100, width: 500, height: 800 },
    { width: 800, height: 1200 },
    400 / 960,
    { width: "200%", height: "125%", left: "-50%", top: "-12.5%" },
  ],
])(
  "a frame inside a %s photo has its corner in the corner of the box",
  (_, frame, image, ratio, place) => {
    const box = cutoutBox(frame, image)
    expect(box.frame.aspectRatio).toBeCloseTo(ratio, 6)
    expect(box.image).toEqual(place)
  }
)
