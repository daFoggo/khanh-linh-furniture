import { createCsrfMiddleware, createStart } from "@tanstack/react-start"
import {
  errorAdapter,
  errorMiddleware,
  securityMiddleware,
} from "@workspace/core/request/middleware"
import { fetchServerFn } from "@workspace/core/request/server-fn-fetch"
import { siteOrigin } from "@workspace/core/request/site-origin"

import { sessionMiddleware } from "./session"

export function createAppStart() {
  const csrfMiddleware = createCsrfMiddleware({
    filter: ({ handlerType, request }) =>
      handlerType === "serverFn" || !["GET", "HEAD"].includes(request.method),
    origin: (value) => value === siteOrigin(),
  })
  return createStart(() => ({
    requestMiddleware: [securityMiddleware, csrfMiddleware, sessionMiddleware],
    functionMiddleware: [errorMiddleware],
    serializationAdapters: [errorAdapter],
    serverFns: { fetch: fetchServerFn },
  }))
}
