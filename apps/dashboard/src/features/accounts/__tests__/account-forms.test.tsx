import { ApiError } from "@workspace/core/errors/api-error"
import type { ReactNode } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { expect, test, vi } from "vite-plus/test"

import { m } from "@/paraglide/messages"
import {
  EditAccountDialog,
  LockAccountDialog,
  NewAccountDialog,
  ResetPasswordDialog,
} from "../components/account-forms"

const mutation = vi.hoisted<{ error: unknown; isError: boolean }>(() => ({
  error: null,
  isError: false,
}))
vi.mock("@tanstack/react-query", async (load) => ({
  ...(await load<object>()),
  useMutation: () => ({
    ...mutation,
    isPending: false,
    reset: () => undefined,
    mutateAsync: () => Promise.reject(mutation.error),
  }),
}))
vi.mock("@/components/confirm-dialog", () => ({
  ConfirmDialog: ({ error }: { error: ReactNode }) => <div>{error}</div>,
}))
vi.mock("@/components/work-drawer", () => ({
  WorkDrawer: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  WorkDrawerBody: ({ children }: { children: ReactNode }) => (
    <div>{children}</div>
  ),
  WorkDrawerFooter: ({ children }: { children: ReactNode }) => (
    <div>{children}</div>
  ),
}))
vi.mock("../queries", () => ({
  createAccountMutation: {},
  lockAccountMutation: {},
  resetPasswordMutation: {},
  updateAccountMutation: {},
}))

test("NewAccountDialog maps server rejections for every field, not only email", () => {
  mutation.isError = true
  mutation.error = new ApiError(422, { fields: ["name"] })
  const onName = renderToStaticMarkup(
    <NewAccountDialog onClose={() => undefined} />
  )
  expect(onName).not.toContain('role="alert"')

  mutation.error = new ApiError(500)
  const onUnexpected = renderToStaticMarkup(
    <NewAccountDialog onClose={() => undefined} />
  )
  expect(onUnexpected).toContain('role="alert"')
})

const onClose = () => undefined
const account = {
  id: 7,
  name: "Lan",
  email: "lan@example.test",
  role: "staff" as const,
  isLocked: false,
}

test.each([
  ["adding", () => <NewAccountDialog onClose={onClose} />, m.save_unanswered()],
  [
    "changing",
    () => (
      <EditAccountDialog account={account} isOwn={false} onClose={onClose} />
    ),
    m.save_unanswered(),
  ],
  [
    "locking",
    () => <LockAccountDialog account={account} onClose={onClose} />,
    m.save_unanswered(),
  ],
  [
    "a new password",
    () => <ResetPasswordDialog account={account} onClose={onClose} />,
    m.accounts_reset_unanswered(),
  ],
])("%s without an answer says where to look", (_name, render, text) => {
  mutation.isError = true
  mutation.error = new ApiError(503)
  expect(renderToStaticMarkup(render())).toContain(`>${text}<`)
})
