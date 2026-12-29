import { ApiError } from "@workspace/core/errors/api-error"
import type { ReactNode } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { expect, test, vi } from "vite-plus/test"

import { UnsureContext } from "@/components/work-drawer"
import { m } from "@/paraglide/messages"
import { FaqError } from "../components/faq-error"
import {
  EditFaqDialog,
  HideFaqDialog,
  NewFaqDialog,
} from "../components/faq-forms"
import { FaqHistoryDialog } from "../components/faq-history"

vi.mock("@tanstack/react-query", async (load) => ({
  ...(await load<object>()),
  useMutation: () => ({
    error: new ApiError(503),
    isError: true,
    isPending: false,
    variables: { from: 1 },
  }),
  useQuery: () => ({ data: [], isError: false }),
  useSuspenseQuery: () => ({ data: [] }),
}))
vi.mock("@/components/confirm-dialog", () => ({
  ConfirmDialog: ({ error }: { error: ReactNode }) => <div>{error}</div>,
}))
vi.mock("@/components/work-drawer", async (load) => ({
  ...(await load<object>()),
  WorkDrawer: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  WorkDrawerBody: ({ children }: { children: ReactNode }) => (
    <div>{children}</div>
  ),
  WorkDrawerFooter: ({ children }: { children: ReactNode }) => (
    <div>{children}</div>
  ),
}))
vi.mock("@/components/history-dialog", () => ({
  HistoryDialog: ({
    renderRestoreError,
  }: {
    renderRestoreError: (version: number) => ReactNode
  }) => <div>{renderRestoreError(1)}</div>,
}))
vi.mock("../queries", () => ({
  createFaqMutation: {},
  faqHistoryQuery: () => ({}),
  faqsQuery: {},
  hideFaqMutation: {},
  restoreFaqMutation: {},
  updateFaqMutation: {},
}))

const onClose = () => undefined
const faq = {
  id: 7,
  version: 2,
  question: "How long?",
  answer: "Three days.",
  isHidden: false,
}

test.each([
  ["adding", () => <NewFaqDialog onClose={onClose} />, m.save_unanswered()],
  [
    "changing",
    () => <EditFaqDialog faq={faq} onClose={onClose} />,
    m.save_unanswered_faq(),
  ],
  [
    "hiding",
    () => <HideFaqDialog faq={faq} onClose={onClose} />,
    m.save_unanswered(),
  ],
  [
    "restoring",
    () => <FaqHistoryDialog faq={faq} onClose={onClose} />,
    m.history_unanswered(),
  ],
])("%s without an answer says where to look", (_name, render, text) => {
  expect(renderToStaticMarkup(render())).toContain(`>${text}<`)
})

test("after a change without an answer, a newer version may be the person's own", () => {
  const error = <FaqError error={new ApiError(409, { code: "stale" })} />
  expect(renderToStaticMarkup(error)).toContain(`>${m.stale_again()}<`)
  expect(
    renderToStaticMarkup(<UnsureContext value>{error}</UnsureContext>)
  ).toContain(`>${m.stale_again_unsure()}<`)
})

test("the answer field ties its marks hint to it with aria-describedby", () => {
  const html = renderToStaticMarkup(<NewFaqDialog onClose={onClose} />)
  const textarea = /<textarea\b[^>]*>/.exec(html)?.[0] ?? ""
  const described = /aria-describedby="([^"]+)"/.exec(textarea)?.[1] ?? ""
  expect(described).toMatch(/-hint$/)
  const start = html.indexOf(`id="${described}"`)
  expect(start).toBeGreaterThan(-1)
  const hint = html.slice(start, html.indexOf("</p>", start))
  expect(hint).toContain(m.faqs_answer_hint())
  expect(hint).toContain("{coc}")
  expect(hint).toContain("{tra}")
  expect(hint).not.toContain("Cài đặt")
})
