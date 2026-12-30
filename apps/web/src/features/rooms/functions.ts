import { createServerFn } from "@tanstack/react-start"

import { roomSchema } from "./schemas"
import { readRoomPage } from "./server"

export const getRoom = createServerFn({ method: "GET" })
  .validator(roomSchema)
  .handler(({ data: { slug } }) => readRoomPage(slug))
