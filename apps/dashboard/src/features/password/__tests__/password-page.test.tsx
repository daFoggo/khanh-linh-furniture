import { ApiError } from "@workspace/core/errors/api-error"
import { renderToStaticMarkup } from "react-dom/server"
import { expect, test, vi } from "vite-plus/test"

import { PasswordPage } from "../components/password-page"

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
vi.mock("../queries", () => ({
  changePasswordMutation: {},
}))

test("PasswordPage maps server rejections for next as well as current", () => {
  mutation.isError = true
  mutation.error = new ApiError(422, { fields: ["next"] })
  const onNext = renderToStaticMarkup(<PasswordPage />)
  expect(onNext).not.toContain('role="alert"')

  mutation.error = new ApiError(500)
  const onUnexpected = renderToStaticMarkup(<PasswordPage />)
  expect(onUnexpected).toContain('role="alert"')
})
