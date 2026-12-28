import { mutationOptions } from "@tanstack/react-query"

import { changePassword } from "./functions"
import type { PasswordChange } from "./schemas"

export const changePasswordMutation = mutationOptions({
  mutationFn: (data: PasswordChange) => changePassword({ data }),
})
