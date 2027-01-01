import { createEntry } from "@workspace/core/request/server-entry"
// why: Start loads route chunks while it answers; shared.server has to load before that, https://nodejs.org/api/async_context.html#static-method-asynclocalstoragesnapshot
import "@workspace/core/request/shared"

import "@/env.server"
import { errorPage } from "@/lib/error-page"

export default createEntry(errorPage)
