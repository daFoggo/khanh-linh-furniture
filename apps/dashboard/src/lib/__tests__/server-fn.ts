import { AsyncLocalStorage } from "node:async_hooks"

import { currentRequest } from "@workspace/core/request/log"

function wrapBuilder(builder: unknown): unknown {
  if (
    typeof builder !== "function" &&
    (typeof builder !== "object" || !builder)
  ) {
    return builder
  }
  return new Proxy(builder, {
    get(target, prop, receiver) {
      const value: unknown = Reflect.get(target, prop, receiver)
      if (typeof value !== "function") return value
      if (prop === "handler") {
        return (fn: unknown) => {
          const server: unknown = Reflect.apply(value, target, [
            (opts: unknown) => {
              const execute: unknown = Reflect.get(
                Object(server),
                "__executeServer"
              )
              if (typeof execute !== "function") {
                throw new Error("missing server executor")
              }
              return Reflect.apply(execute, server, [opts])
            },
            fn,
          ])
          return server
        }
      }
      return (...args: unknown[]) =>
        wrapBuilder(Reflect.apply(value, target, args))
    },
    apply(target, thisArg, args) {
      if (typeof target !== "function") return target
      return wrapBuilder(Reflect.apply(target, thisArg, args))
    },
  })
}

export function withServerFnExecution<T extends { createServerFn: unknown }>(
  start: T
) {
  const original = start.createServerFn
  if (typeof original !== "function") {
    throw new Error("createServerFn is not a function")
  }
  return {
    ...start,
    createServerFn: (...args: unknown[]) =>
      wrapBuilder(Reflect.apply(original, start, args)),
  }
}

export function runInServerRequest<T>(url: string, run: () => Promise<T>) {
  const request = new Request(url)
  const storage: unknown = Reflect.get(
    globalThis,
    Symbol.for("tanstack-start:start-storage-context")
  )
  if (!(storage instanceof AsyncLocalStorage)) {
    throw new Error("TanStack Start storage context is missing")
  }
  return storage.run(
    {
      request,
      contextAfterGlobalMiddlewares: {},
      executedRequestMiddlewares: new Set(),
    },
    () => currentRequest.run({ id: "test", request }, run)
  )
}
