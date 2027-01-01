import { expect, test } from "vite-plus/test"

import { clampCrop, MIN_CROP_SIZE, moveCrop, resizeCrop } from "../crop"

test("clampCrop keeps coordinates integers within 0..1000 and enforces minimum size", () => {
  expect(clampCrop({ x: -50, y: -20, width: 400, height: 300 })).toEqual({
    x: 0,
    y: 0,
    width: 400,
    height: 300,
  })
  expect(clampCrop({ x: 980, y: 980, width: 100, height: 100 })).toEqual({
    x: 900,
    y: 900,
    width: 100,
    height: 100,
  })
  expect(clampCrop({ x: 100, y: 100, width: 10, height: 5 })).toEqual({
    x: 100,
    y: 100,
    width: MIN_CROP_SIZE,
    height: MIN_CROP_SIZE,
  })
  expect(
    clampCrop({
      x: Number.NaN,
      y: 10.7,
      width: 2000,
      height: Number.POSITIVE_INFINITY,
    })
  ).toEqual({
    x: 0,
    y: 11,
    width: 1000,
    height: 989,
  })
})

test("moveCrop shifts inside bounds without resizing", () => {
  const box = { x: 200, y: 200, width: 400, height: 300 }
  expect(moveCrop(box, 100, -50)).toEqual({
    x: 300,
    y: 150,
    width: 400,
    height: 300,
  })
  expect(moveCrop(box, 900, 900)).toEqual({
    x: 600,
    y: 700,
    width: 400,
    height: 300,
  })
  expect(moveCrop(box, -900, -900)).toEqual({
    x: 0,
    y: 0,
    width: 400,
    height: 300,
  })
})

test("resizeCrop handles all four corners and stops inverted drags at minimum size", () => {
  const box = { x: 200, y: 200, width: 400, height: 400 }
  expect(resizeCrop(box, "nw", -100, -50)).toEqual({
    x: 100,
    y: 150,
    width: 500,
    height: 450,
  })
  expect(resizeCrop(box, "nw", 900, 900)).toEqual({
    x: 550,
    y: 550,
    width: MIN_CROP_SIZE,
    height: MIN_CROP_SIZE,
  })
  expect(resizeCrop(box, "ne", 200, -100)).toEqual({
    x: 200,
    y: 100,
    width: 600,
    height: 500,
  })
  expect(resizeCrop(box, "sw", -300, 500)).toEqual({
    x: 0,
    y: 200,
    width: 600,
    height: 800,
  })
  expect(resizeCrop(box, "se", -900, -900)).toEqual({
    x: 200,
    y: 200,
    width: MIN_CROP_SIZE,
    height: MIN_CROP_SIZE,
  })
})
