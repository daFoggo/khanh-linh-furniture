import "@workspace/auth/instance"
import "@workspace/core/env"
import { readDataDir } from "@workspace/db/env"

export const dataDir = readDataDir()
