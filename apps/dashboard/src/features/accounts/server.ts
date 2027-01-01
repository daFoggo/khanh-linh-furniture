import { setResponseHeader } from "@tanstack/react-start/server"
import { auth } from "@workspace/auth/instance"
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

export async function addAccount(
  owner: User,
  account: z.output<typeof newAccountSchema>
) {
  const result = await orUnavailable(() => createUser(db, account))
  if (result === "email-taken") {
    throw new ApiError(409, { code: "email_taken", fields: ["email"] })
  }
  auth.log("account-created", { actor: owner.id, account: result })
}

function refuseOwn(owner: User, id: number) {
  if (owner.id === id) throw new ApiError(403, { code: "own_account" })
}

async function change(run: () => ReturnType<typeof changeUser>) {
  const result = await orUnavailable(run)
  if (result === "last-owner") throw new ApiError(409, { code: "last_owner" })
  if (result === "missing") throw new ApiError(404)
}

export async function changeAccount(
  owner: User,
  { id, name, role }: z.output<typeof accountChangeSchema>
) {
  if (role !== owner.role) refuseOwn(owner, id)
  const before =
    owner.id === id
      ? owner
      : (await orUnavailable(() => listUsers(db))).find(
          (person) => person.id === id
        )
  await change(() =>
    changeUser(db, id, owner.id === id ? { name } : { name, role })
  )
  if (owner.id !== id && before && before.role !== role) {
    auth.log("role-changed", { actor: owner.id, account: id })
  }
}

export async function lockAccount(
  owner: User,
  { id, isLocked }: z.output<typeof accountLockSchema>
) {
  refuseOwn(owner, id)
  await change(() => changeUser(db, id, { isDisabled: isLocked }))
  auth.log(isLocked ? "account-locked" : "account-unlocked", {
    actor: owner.id,
    account: id,
  })
}

export async function replacePassword(
  owner: User,
  { id, password }: z.output<typeof passwordResetSchema>
) {
  refuseOwn(owner, id)
  await change(() => resetPassword(db, id, password))
  auth.log("password-reset", { actor: owner.id, account: id })
}
