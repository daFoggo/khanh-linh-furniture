import { QueryClient } from "@tanstack/react-query"
import { createRouter } from "@tanstack/react-router"
import type { AnyRoute, AnyRouter } from "@tanstack/router-core"
import {
  createIsomorphicFn,
  getGlobalStartContext,
} from "@tanstack/react-start"
import { setupRouterSsrQueryIntegration } from "@tanstack/react-router-ssr-query"
import { createErrorWatcher } from "@workspace/core/errors/report-error"

import { DefaultError } from "@/components/default-error"
import { DefaultNotFound } from "@/components/default-not-found"
import { deLocalizeUrl, localizeUrl } from "@/paraglide/runtime"
import { routeTree } from "./routeTree.gen"

const getNonce = createIsomorphicFn()
  .server(() => {
    try {
      return getGlobalStartContext()?.nonce
    } catch {
      return undefined
    }
  })
  .client(
    () =>
      document.querySelector<HTMLMetaElement>('meta[property="csp-nonce"]')
        ?.content
  )

const watchErrors = createIsomorphicFn().client((router: AnyRouter) => {
  router.stores.published.subscribe(createErrorWatcher())
})

// why: the router loads the page again after a Back that a dialog held back, and an ended session or a lost connection would then take the dialog away, https://tanstack.com/router/latest/docs/guide/navigation-blocking
const stayOnBlockedBack = createIsomorphicFn().client((router: AnyRouter) => {
  const { load } = router
  router.load = async (options) => {
    const type = options?.action?.type
    const isMove = type === "BACK" || type === "FORWARD" || type === "GO"
    const { __TSR_key: key } = router.history.location.state
    const { __TSR_key: loaded } = router.latestLocation.state
    if (isMove && key === loaded) return
    await load(options)
  }
})

// shortcut: loads the code of every page once the first is there, limit it to the menu when the dashboard has many pages
const loadPages = createIsomorphicFn().client((router: AnyRouter) => {
  router.subscribe("onRendered", () => {
    for (const route of Object.values<AnyRoute>(router.routesById)) {
      router.loadRouteChunk(route)?.catch(() => undefined)
    }
  })
})

export function getRouter() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false, staleTime: 30_000, networkMode: "always" },
      mutations: { networkMode: "always" },
    },
  })
  const router = createRouter({
    routeTree,
    context: { queryClient },
    ssr: { nonce: getNonce() },
    rewrite: {
      input: ({ url }) => deLocalizeUrl(url),
      output: ({ url }) => localizeUrl(url),
    },
    scrollRestoration: true,
    // why: a query that meets an ended session leaves the page, and pointing at a link must not do that, https://www.w3.org/WAI/WCAG22/Understanding/on-focus
    defaultPreload: false,
    defaultErrorComponent: DefaultError,
    defaultNotFoundComponent: DefaultNotFound,
  })
  setupRouterSsrQueryIntegration({ router, queryClient })
  const mutations = queryClient.getMutationCache()
  const { onError } = mutations.config
  mutations.config = {
    ...mutations.config,
    // why: the way to the sign-in never ends while a dialog holds it back, and the save would wait for it, https://tanstack.com/router/latest/docs/guide/navigation-blocking
    onError: (...failure) => {
      void onError?.(...failure)
    },
  }
  stayOnBlockedBack(router)
  watchErrors(router)
  loadPages(router)

  return router
}

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof getRouter>
  }
}

declare module "@tanstack/router-core" {
  interface RouterReadableStore<TValue> {
    subscribe: (listener: (value: TValue) => void) => unknown
  }
}
