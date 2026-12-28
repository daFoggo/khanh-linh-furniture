import { createServerFn } from "@tanstack/react-start"
import { requireStaff } from "@workspace/auth/session"

import { passwordChangeSchema } from "./schemas"
import { changeOwnPassword } from "./server"

export const changePassword = createServerFn({ method: "POST" })
  .middleware([requireStaff])
  .validator(passwordChangeSchema)
  .handler(({ context, data }) => changeOwnPassword(context.user, data))
