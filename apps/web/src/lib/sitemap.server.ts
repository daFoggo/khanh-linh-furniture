import { orUnavailable } from "@workspace/auth/unavailable"

import { readShopSettings } from "./settings.server"

// shortcut: only the pages that exist, add each kind of page with the route that opens it; `listSitemap` and `listProducts` say which of them have goods
export const readSitemap = () =>
  orUnavailable(async () => {
    await readShopSettings()
    return ["", "danh-muc"]
  })
