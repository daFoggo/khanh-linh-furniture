import "@workspace/auth/instance"
import { env } from "@workspace/core/env"
import { readDataDir } from "@workspace/db/env"

export const appUrl = env.APP_URL
export const dataDir = readDataDir()
