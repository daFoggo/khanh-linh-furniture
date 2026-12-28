import { createServerFn } from "@tanstack/react-start"
import { auth } from "@workspace/auth/instance"

import { signInSchema } from "./schemas"

export const signIn = createServerFn({ method: "POST" })
  .validator(signInSchema)
  .handler(({ data: { email, password } }) => auth.signIn(email, password))
