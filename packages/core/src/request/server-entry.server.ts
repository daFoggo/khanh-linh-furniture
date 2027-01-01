import type { Server } from "node:http"

import { createServerEntry } from "@tanstack/react-start/server-entry"

import { readRequestId } from "../errors/api-error"
import { wantsPage } from "../errors/error-page"
import { currentRequest, logConsole, logError } from "./log.server"
import { movedAddress } from "./old-address"
import { readBody } from "./read-body.server"
import { renderPage } from "./start-handler.server"

type ErrorPage = (failure: { status: number; requestId?: string }) => Response
type EntryOptions = { ownBodyLimit?: string[] }

const maxBodyBytes = 2 * 1024 * 1024
const bodyTimeoutMs = 30_000

// why: a proxy that sends a request on a connection at the moment when it is closed answers 502, https://developers.cloudflare.com/tunnel/reference/origin-parameters/#keepalivetimeout
const idleConnectionMs = 95_000

type ServedRequest = Request & {
  runtime?: { node?: { req: { socket: { server?: Partial<Server> } } } }
}

function keepIdleConnections(request: ServedRequest) {
  const server = request.runtime?.node?.req.socket.server
  if (server) server.keepAliveTimeout = idleConnectionMs
}

function closing(response: Response) {
  // why: the rest of a slow body would be read as the next request, https://www.rfc-editor.org/rfc/rfc9110#name-408-request-timeout
  response.headers.set("Connection", "close")
  return response
}

export function createEntry(
  errorPage: ErrorPage,
  { ownBodyLimit = [] }: EntryOptions = {}
) {
  if (import.meta.env.PROD) logConsole()
  const exempt = new Set(ownBodyLimit)

  return createServerEntry({
    fetch: (request, options) =>
      currentRequest.run({ id: crypto.randomUUID(), request }, async () => {
        keepIdleConnections(request)
        const moved = movedAddress(request.url)
        if (moved) {
          return new Response(null, {
            status: 308,
            headers: { Location: moved },
          })
        }
        let incoming = request
        const method = request.method.toUpperCase()
        if (
          method !== "GET" &&
          method !== "HEAD" &&
          !exempt.has(new URL(request.url).pathname)
        ) {
          const hadBody = request.body !== null
          const body = await readBody(request, maxBodyBytes, bodyTimeoutMs)
          if (body === "too_large") return new Response(null, { status: 413 })
          if (body === "too_slow")
            return closing(new Response(null, { status: 408 }))
          if (body === "aborted") return new Response(null, { status: 499 })
          if (hadBody) {
            const headers = new Headers(request.headers)
            headers.delete("transfer-encoding")
            incoming = new Request(request.url, {
              method: request.method,
              headers,
              body,
              signal: request.signal,
            })
          }
        }
        try {
          const response = await renderPage(incoming, options)
          return response.status === 408 ? closing(response) : response
        } catch (error) {
          if (
            import.meta.env.DEV ||
            incoming.signal.aborted ||
            !wantsPage(incoming)
          ) {
            throw error
          }
          const requestId = readRequestId(logError("route", incoming, error))
          return errorPage({ status: 500, requestId })
        }
      }),
  })
}
