import { createServerEntry } from "@tanstack/react-start/server-entry"

import { readRequestId } from "../errors/api-error"
import { wantsPage } from "../errors/error-page"
import { currentRequest, logConsole, logError } from "./log.server"
import { movedAddress } from "./old-address"
import { renderPage } from "./start-handler.server"

type ErrorPage = (failure: { status: number; requestId?: string }) => Response

export function createEntry(errorPage: ErrorPage) {
  if (import.meta.env.PROD) logConsole()

  return createServerEntry({
    fetch: (request, options) =>
      currentRequest.run({ id: crypto.randomUUID(), request }, async () => {
        const moved = movedAddress(request.url)
        if (moved) {
          return new Response(null, {
            status: 308,
            headers: { Location: moved },
          })
        }
        try {
          return await renderPage(request, options)
        } catch (error) {
          if (
            import.meta.env.DEV ||
            request.signal.aborted ||
            !wantsPage(request)
          ) {
            throw error
          }
          const requestId = readRequestId(logError("route", request, error))
          return errorPage({ status: 500, requestId })
        }
      }),
  })
}
