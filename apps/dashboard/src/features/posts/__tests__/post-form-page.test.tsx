import { ApiError, ConnectionError } from "@workspace/core/errors/api-error"
import type { ReactNode } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { beforeEach, expect, test, vi } from "vite-plus/test"

import { m } from "@/paraglide/messages"
import { PostError } from "../components/post-error"
import { PostFormPage } from "../components/post-form-page"
import type { PostDetail } from "../queries"

const mutation = vi.hoisted<{ error: unknown; isError: boolean }>(() => ({
  error: null,
  isError: false,
}))
vi.mock("@tanstack/react-query", async (load) => ({
  ...(await load<object>()),
  useMutation: () => ({
    ...mutation,
    isPending: false,
    isSuccess: false,
    reset: () => undefined,
    mutate: () => undefined,
  }),
  useQuery: () => ({
    data: undefined,
    isError: false,
    refetch: () => Promise.resolve({ data: undefined, isError: false }),
  }),
}))
vi.mock("@tanstack/react-router", () => ({
  Link: ({
    children,
    activeOptions: _activeOptions,
    to: _to,
    ...props
  }: {
    children?: ReactNode
    activeOptions?: unknown
    to?: unknown
  }) => <span {...props}>{children}</span>,
  isRedirect: () => false,
  useBlocker: () => ({ status: "idle" }),
  useHydrated: () => true,
  useNavigate: () => () => Promise.resolve(),
}))
vi.mock("../components/post-editor", () => ({
  PostEditor: () => <div data-testid="post-editor" />,
}))
vi.mock("../queries", () => ({
  createPostMutation: {},
  postDetailQuery: () => ({}),
  updatePostMutation: {},
}))

const detail: PostDetail = {
  id: 1,
  version: 2,
  publishedAt: null,
  hiddenAt: null,
  updatedAt: new Date("2027-01-01T00:00:00Z"),
  photoMeta: {},
  post: {
    slug: "bai-viet-dai",
    title: "Bài viết dài",
    summary: "Tóm tắt đang gõ",
    cover: null,
    content: {
      type: "doc",
      content: [
        { type: "paragraph", content: [{ type: "text", text: "Nội dung" }] },
      ],
    },
  },
}

beforeEach(() => {
  mutation.error = null
  mutation.isError = false
})

test("PostError shows a too-long message on 413 and fallback on 500", () => {
  for (const error of [new ConnectionError(413), new ApiError(413)]) {
    expect(renderToStaticMarkup(<PostError error={error} />)).toContain(
      "Bài quá dài, hãy bớt chữ hoặc liên kết."
    )
  }
  expect(
    renderToStaticMarkup(<PostError error={new ApiError(500)} />)
  ).toContain(m.save_failed())
})

test("PostFormPage shows the message of a 413 beside the form, not in place of it", () => {
  mutation.isError = true
  mutation.error = new ConnectionError(413)
  const html = renderToStaticMarkup(<PostFormPage detail={detail} />)

  expect(html).toContain('role="alert"')
  expect(html).toContain("Bài quá dài, hãy bớt chữ hoặc liên kết.")
  expect(html).toContain("Bài viết dài")
  expect(html).toContain("Tóm tắt đang gõ")
  expect(html).not.toContain(m.ended_title())
  expect(html).not.toContain(m.stale_title())
})
