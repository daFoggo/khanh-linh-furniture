import { drizzle } from "drizzle-orm/node-postgres"
import { DatabaseError, Pool } from "pg"

import { HashQueueFull } from "./password.server.ts"

const sqlStateUnavailable = /^(08|53|57)|^25P03$/
const networkUnavailable = new Set([
  "ECONNREFUSED",
  "ECONNRESET",
  "ECONNABORTED",
  "ETIMEDOUT",
  "ENOTFOUND",
  "EAI_AGAIN",
  "EHOSTUNREACH",
  "ENETUNREACH",
  "EHOSTDOWN",
  "ENETDOWN",
  "EPIPE",
  "ERR_SOCKET_CLOSED",
])
const pgUnavailableMessages = new Set([
  "Query read timeout",
  "Connection terminated",
  "Connection terminated unexpectedly",
  "Connection terminated due to connection timeout",
  "timeout expired",
  "timeout exceeded when trying to connect",
  "Client has encountered a connection error and is not queryable",
  "Client was closed and is not queryable",
  "Cannot use a pool after calling end on the pool",
  "The server does not support SSL connections",
  "There was an error establishing an SSL connection",
])

export function isUnavailableError(error: unknown): boolean {
  const queue: unknown[] = [error]
  const seen = new Set<unknown>()
  while (queue.length > 0) {
    const current = queue.shift()
    if (!current || typeof current !== "object" || seen.has(current)) continue
    seen.add(current)
    if (current instanceof HashQueueFull) return true
    if (current instanceof DatabaseError) {
      if (
        typeof current.code === "string" &&
        sqlStateUnavailable.test(current.code)
      ) {
        return true
      }
    } else {
      const code: unknown = Reflect.get(current, "code")
      if (typeof code === "string" && networkUnavailable.has(code)) return true
      if (
        current instanceof Error &&
        pgUnavailableMessages.has(current.message)
      ) {
        return true
      }
    }
    if ("cause" in current) queue.push(current.cause)
    if (current instanceof AggregateError) queue.push(...current.errors)
  }
  return false
}

type DbOptions = {
  max?: number
  connectionTimeoutMillis?: number
  queryTimeout?: number
}

export function createDb(connectionString: string, options: DbOptions = {}) {
  const pool = new Pool({
    connectionString,
    max: options.max ?? 10,
    connectionTimeoutMillis: options.connectionTimeoutMillis ?? 5000,
    statement_timeout: 10_000,
    query_timeout: options.queryTimeout ?? 11_000,
    idle_in_transaction_session_timeout: 10_000,
  })
  // why: the pool listens only while a connection is idle, https://node-postgres.com/apis/pool#error
  pool.on("connect", (client) =>
    client.on("error", (error) => console.error("[db] connection", error))
  )
  pool.on("error", () => {})
  return drizzle({ client: pool, casing: "snake_case" })
}
export type Db = ReturnType<typeof createDb>
export type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0]
