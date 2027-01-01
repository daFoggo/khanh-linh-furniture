import { createEntry } from "@workspace/core/request/server-entry"

import "@/env.server"
import { errorPage } from "@/lib/error-page"

export default createEntry(errorPage, {
  ownBodyLimit: ["/dashboard/api/photos", "/dashboard/api/photo-cutout"],
})
