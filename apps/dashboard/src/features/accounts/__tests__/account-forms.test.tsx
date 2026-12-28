import { ApiError } from "@workspace/core/errors/api-error"
import type { ReactNode } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { expect, test, vi } from "vite-plus/test"

import { NewAccountDialog } from "../components/account-forms"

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
vi.mock("@/components/work-dialog", () => ({
  WorkDialog: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  WorkDialogFooter: ({ children }: { children: ReactNode }) => (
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
