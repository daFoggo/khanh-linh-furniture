import { createDb } from "./client.server.ts"
import { env } from "./env.server.ts"

export const db = createDb(env.DATABASE_URL)
