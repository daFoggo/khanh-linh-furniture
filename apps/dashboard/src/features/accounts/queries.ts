import { mutationOptions, queryOptions } from "@tanstack/react-query"
import type { QueryClient } from "@tanstack/react-query"
import { isRedirect } from "@tanstack/react-router"

import {
  createAccount,
  getAccounts,
  resetAccountPassword,
  setAccountLocked,
  updateAccount,
} from "./functions"
import type {
  AccountChange,
  AccountLock,
  NewAccount,
  PasswordReset,
} from "./schemas"

export const accountsQuery = queryOptions({
  queryKey: ["accounts"],
  queryFn: () => getAccounts(),
})

const readAgain = (client: QueryClient, error: unknown) =>
  isRedirect(error) ? undefined : client.invalidateQueries()

export const createAccountMutation = mutationOptions({
  mutationFn: (data: NewAccount) => createAccount({ data }),
  onSettled: (_data, error, _input, _result, { client }) =>
    readAgain(client, error),
})

export const updateAccountMutation = mutationOptions({
  mutationFn: (data: AccountChange) => updateAccount({ data }),
  onSettled: (_data, error, _input, _result, { client }) =>
    readAgain(client, error),
})

export const lockAccountMutation = mutationOptions({
  mutationFn: (data: AccountLock) => setAccountLocked({ data }),
  onSettled: (_data, error, _input, _result, { client }) =>
    readAgain(client, error),
})

export const resetPasswordMutation = mutationOptions({
  mutationFn: (data: PasswordReset) => resetAccountPassword({ data }),
  onSettled: (_data, error, _input, _result, { client }) =>
    readAgain(client, error),
})
