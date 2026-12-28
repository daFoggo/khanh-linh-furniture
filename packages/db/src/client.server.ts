import { drizzle } from "drizzle-orm/node-postgres"
import { Pool } from "pg"

export function createDb(connectionString: string) {
  const pool = new Pool({
    connectionString,
    max: 10,
    connectionTimeoutMillis: 5000,
    statement_timeout: 10_000,
    query_timeout: 11_000,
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
