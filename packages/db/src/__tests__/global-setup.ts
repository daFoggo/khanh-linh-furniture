import { createAppRole } from "../migrate.server.ts"
import { adminUrl, appUrl } from "./urls.ts"

export const setup = () => createAppRole(adminUrl(), appUrl())
