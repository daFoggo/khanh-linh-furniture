import { createServerFn } from "@tanstack/react-start"
import { requireOwner } from "@workspace/auth/session"
import { newAccountSchema } from "@workspace/db/user"

import {
  accountChangeSchema,
  accountLockSchema,
  passwordResetSchema,
} from "./schemas"
import {
  addAccount,
  changeAccount,
  lockAccount,
  readAccounts,
  replacePassword,
} from "./server"

export const getAccounts = createServerFn({ method: "GET" })
  .middleware([requireOwner])
  .handler(() => readAccounts())

export const createAccount = createServerFn({ method: "POST" })
  .middleware([requireOwner])
  .validator(newAccountSchema)
  .handler(({ context, data }) => addAccount(context.user, data))

export const updateAccount = createServerFn({ method: "POST" })
  .middleware([requireOwner])
  .validator(accountChangeSchema)
  .handler(({ context, data }) => changeAccount(context.user, data))

export const setAccountLocked = createServerFn({ method: "POST" })
  .middleware([requireOwner])
  .validator(accountLockSchema)
  .handler(({ context, data }) => lockAccount(context.user, data))

export const resetAccountPassword = createServerFn({ method: "POST" })
  .middleware([requireOwner])
  .validator(passwordResetSchema)
  .handler(({ context, data }) => replacePassword(context.user, data))
