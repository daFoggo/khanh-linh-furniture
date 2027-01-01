import { createServerFn } from "@tanstack/react-start"
import { requireStaff } from "@workspace/auth/session"
import { showroomSchema } from "@workspace/db/content"

import {
  showroomChangeSchema,
  showroomHiddenSchema,
  showroomIdSchema,
  showroomMoveSchema,
  showroomRestoreSchema,
  showroomVersionSchema,
} from "./schemas"
import {
  addShowroom,
  bringShowroomBack,
  changeShowroom,
  changeShowroomPlace,
  hideShowroom,
  readOldShowroom,
  readShowroomHistory,
  readShowrooms,
} from "./server"

export const getShowrooms = createServerFn({ method: "GET" })
  .middleware([requireStaff])
  .handler(() => readShowrooms())

export const getShowroomHistory = createServerFn({ method: "GET" })
  .middleware([requireStaff])
  .validator(showroomIdSchema)
  .handler(({ data }) => readShowroomHistory(data.id))

export const getOldShowroom = createServerFn({ method: "GET" })
  .middleware([requireStaff])
  .validator(showroomVersionSchema)
  .handler(({ data }) => readOldShowroom(data))

export const createShowroom = createServerFn({ method: "POST" })
  .middleware([requireStaff])
  .validator(showroomSchema)
  .handler(({ context, data }) => addShowroom(context.user, data))

export const updateShowroom = createServerFn({ method: "POST" })
  .middleware([requireStaff])
  .validator(showroomChangeSchema)
  .handler(({ context, data }) => changeShowroom(context.user, data))

export const setShowroomHidden = createServerFn({ method: "POST" })
  .middleware([requireStaff])
  .validator(showroomHiddenSchema)
  .handler(({ context, data }) => hideShowroom(context.user, data))

export const restoreShowroom = createServerFn({ method: "POST" })
  .middleware([requireStaff])
  .validator(showroomRestoreSchema)
  .handler(({ context, data }) => bringShowroomBack(context.user, data))

export const moveShowroom = createServerFn({ method: "POST" })
  .middleware([requireStaff])
  .validator(showroomMoveSchema)
  .handler(({ data }) => changeShowroomPlace(data))
