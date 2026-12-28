import type { QueryClient } from "@tanstack/react-query"
import {
  HeadContent,
  Scripts,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
} from "@tanstack/react-router"
import { NonceProvider } from "@workspace/ui/components/csp"
import { PageProgress, SkipLink } from "@workspace/ui/components/page"
import { Toaster } from "@workspace/ui/components/toast"

import { env } from "@/env"
import { m } from "@/paraglide/messages"
import { getLocale } from "@/paraglide/runtime"
import appCss from "@/styles.css?url"

export const Route = createRootRouteWithContext<{
  queryClient: QueryClient
}>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: env.VITE_APP_TITLE },
      { name: "robots", content: "noindex" },
    ],
    links: [{ rel: "stylesheet", href: appCss }],
  }),
  shellComponent: RootDocument,
})

function RootDocument({ children }: { children: React.ReactNode }) {
  const isLoading = useRouterState({ select: (state) => state.isLoading })
  const nonce = useRouter().options.ssr?.nonce

  return (
    <html lang={getLocale()}>
      <head>
        <HeadContent />
      </head>
      <body data-density="compact" className="flex min-h-svh flex-col">
        <NonceProvider nonce={nonce}>
          <SkipLink>{m.skip_link()}</SkipLink>
          {isLoading && <PageProgress label={m.page_loading()} />}
          {children}
          <Toaster label={m.toast_region()} closeLabel={m.toast_close()} />
        </NonceProvider>
        <Scripts />
      </body>
    </html>
  )
}
