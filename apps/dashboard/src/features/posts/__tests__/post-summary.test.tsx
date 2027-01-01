import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import type { Post } from "@workspace/db/post"
import { renderToString } from "react-dom/server"
import { expect, test, vi } from "vite-plus/test"

import { PostSummary } from "../components/post-summary"

vi.mock("@/env", () => ({ env: { VITE_APP_TITLE: "Khánh Linh" } }))
vi.mock("../queries", () => ({
  postProductsQuery: { queryKey: ["products"], queryFn: () => [] },
}))

const old: Post = {
  title: "Chọn sofa",
  slug: "chon-sofa",
  summary: "",
  cover: null,
  content: { type: "doc", content: [] },
}
const shown = (change: Partial<Post>) =>
  renderToString(
    <QueryClientProvider client={new QueryClient()}>
      <PostSummary post={{ ...old, ...change }} photoMeta={{}} />
    </QueryClientProvider>
  )

test("an old version shows the introduction also without a name", () => {
  const html = shown({ authorName: "", authorNote: "Thợ mộc ở xưởng" })
  expect(html).toContain("Thợ mộc ở xưởng")
  expect(html).toContain("Khánh Linh")
  expect(shown({ authorName: "", authorNote: "" })).not.toContain("Khánh Linh")
})
