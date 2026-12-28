import { setResponseHeader } from "@tanstack/react-start/server"
import { orUnavailable } from "@workspace/auth/unavailable"
import { ApiError } from "@workspace/core/errors/api-error"
import { db } from "@workspace/db/instance"
import type { newAccountSchema, User } from "@workspace/db/user"
import {
  changeUser,
  createUser,
  listUsers,
  resetPassword,
} from "@workspace/db/users"
import type { z } from "zod/mini"

import type {
  accountChangeSchema,
  accountLockSchema,
  passwordResetSchema,
} from "./schemas"

export function readAccounts() {
  setResponseHeader("Cache-Control", "private, no-store")
  return orUnavailable(() => listUsers(db))
}

export async function addAccount(account: z.output<typeof newAccountSchema>) {
  const result = await orUnavailable(() => createUser(db, account))
  if (result === "email-taken") {
    throw new ApiError(409, { code: "email_taken", fields: ["email"] })
  }
}

function refuseOwn(owner: User, id: number) {
  if (owner.id === id) throw new ApiError(403, { code: "own_account" })
}

async function change(run: () => ReturnType<typeof changeUser>) {
  const result = await orUnavailable(run)
  if (result === "last-owner") throw new ApiError(409, { code: "last_owner" })
  if (result === "missing") throw new ApiError(404)
}

export function changeAccount(
  owner: User,
  { id, name, role }: z.output<typeof accountChangeSchema>
) {
  if (role !== owner.role) refuseOwn(owner, id)
  return change(() =>
    changeUser(db, id, owner.id === id ? { name } : { name, role })
  )
}

export function lockAccount(
  owner: User,
  { id, isLocked }: z.output<typeof accountLockSchema>
) {
  refuseOwn(owner, id)
  return change(() => changeUser(db, id, { isDisabled: isLocked }))
}

export function replacePassword(
  owner: User,
  { id, password }: z.output<typeof passwordResetSchema>
) {
  refuseOwn(owner, id)
  return change(() => resetPassword(db, id, password))
}
