import { notFound } from "@tanstack/react-router"
import { orUnavailable } from "@workspace/auth/unavailable"
import { db } from "@workspace/db/instance"
import { listRooms, readRoom } from "@workspace/db/shop-reader"

import { m } from "@/paraglide/messages"
import { describeRoom } from "./head"

export const readRoomPage = (slug: string | undefined) =>
  orUnavailable(async () => {
    const [rooms, room] = await Promise.all([
      listRooms(db),
      readRoom(db, slug, new Date()),
    ])
    if (!room && slug !== undefined) throw notFound()
    return {
      rooms,
      room: room ?? null,
      page: room ? describeRoom(room) : { title: m.rooms_title() },
    }
  })
