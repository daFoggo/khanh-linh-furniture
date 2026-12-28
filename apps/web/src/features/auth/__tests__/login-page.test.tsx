import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import {
  RouterContextProvider,
  createMemoryHistory,
  createRootRoute,
  createRouter,
} from "@tanstack/react-router"
import { renderToStaticMarkup } from "react-dom/server"
import { expect, test, vi } from "vite-plus/test"

import { LoginPage } from "../components/login-page"

vi.mock("../functions", () => ({}))
vi.mock("@workspace/auth/functions", () => ({}))

test("a password sent without JavaScript stays out of the URL", () => {
  const router = createRouter({
    routeTree: createRootRoute(),
    history: createMemoryHistory(),
  })
  const html = renderToStaticMarkup(
    <RouterContextProvider router={router}>
      <QueryClientProvider client={new QueryClient()}>
        <LoginPage returnTo="/" error={undefined} />
      </QueryClientProvider>
    </RouterContextProvider>
  )
  expect(html).toMatch(/<form[^>]* method="post"/)
})
