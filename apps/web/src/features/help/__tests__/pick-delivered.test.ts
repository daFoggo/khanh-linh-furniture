import type { ShopPhoto } from "@workspace/db/shop"
import { expect, test } from "vite-plus/test"

import { pickDelivered } from "../pick-delivered"

const card = (id: string, change = {}) => ({
  photo: {
    id,
    width: 1000,
    height: 1000,
    transparent: true,
    colourId: null,
    role: "main",
    alt: id,
    focusX: 50,
    focusY: 50,
    box: { x: 0, y: 0, width: 1000, height: 1000 },
  } satisfies ShopPhoto,
  isSoldOut: false,
  wide: false,
  hanging: false,
  ...change,
})

test("the wide product that stands on the floor is shown, else another one", () => {
  const chair = card("chair")
  const lamp = card("lamp", { wide: true, hanging: true })
  const gone = card("gone", { wide: true, isSoldOut: true })
  const sofa = card("sofa", { wide: true })
  expect(pickDelivered([lamp, gone, chair, sofa])?.id).toBe("sofa")
  expect(pickDelivered([lamp, gone, chair])?.id).toBe("chair")
})

test("without a product cut from its background there is no picture", () => {
  const inRoom = card("room")
  expect(
    pickDelivered([
      { ...inRoom, photo: { ...inRoom.photo, box: null } },
      { ...inRoom, photo: null },
    ])
  ).toBeNull()
  expect(pickDelivered([])).toBeNull()
})
