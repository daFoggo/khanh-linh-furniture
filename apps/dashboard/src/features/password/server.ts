import { auth } from "@workspace/auth/instance"
import { signInAgain } from "@workspace/auth/sign-in-again"
import { ApiError } from "@workspace/core/errors/api-error"
import type { User } from "@workspace/db/user"

import type { PasswordChange } from "./schemas"

export async function changeOwnPassword(
  user: User,
  { current, next }: PasswordChange
) {
  const result = await auth.changePassword(user.id, current, next)
  if (result === "ended") throw signInAgain()
  if (result === "rejected") {
    throw new ApiError(422, { code: "wrong_password", fields: ["current"] })
  }
  if (result === "blocked") throw new ApiError(429, { code: "too_many_tries" })
}
