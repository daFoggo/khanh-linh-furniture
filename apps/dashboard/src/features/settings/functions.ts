import { createServerFn } from "@tanstack/react-start"
import { requireOwner } from "@workspace/auth/session"
import { settingKeySchema } from "@workspace/db/settings"
import { z } from "zod/mini"

import {
  legalChangeSchema,
  policyChangeSchema,
  sellerChangeSchema,
  settingRestoreSchema,
  settingVersionSchema,
} from "./schemas"
import {
  bringSettingBack,
  changeLegalSetting,
  changePolicySetting,
  changeSellerSetting,
  readAdminSettings,
  readOldSettingByKey,
  readSettingHistoryByKey,
} from "./server"

const historyInputSchema = z.object({ key: settingKeySchema })

export const getSettings = createServerFn({ method: "GET" })
  .middleware([requireOwner])
  .handler(() => readAdminSettings())

export const getSettingHistory = createServerFn({ method: "GET" })
  .middleware([requireOwner])
  .validator(historyInputSchema)
  .handler(({ data }) => readSettingHistoryByKey(data.key))

export const getOldSetting = createServerFn({ method: "GET" })
  .middleware([requireOwner])
  .validator(settingVersionSchema)
  .handler(({ data }) => readOldSettingByKey(data))

export const updatePolicySetting = createServerFn({ method: "POST" })
  .middleware([requireOwner])
  .validator(policyChangeSchema)
  .handler(({ context, data }) =>
    changePolicySetting(context.user, data.version, data.value)
  )

export const updateSellerSetting = createServerFn({ method: "POST" })
  .middleware([requireOwner])
  .validator(sellerChangeSchema)
  .handler(({ context, data }) =>
    changeSellerSetting(context.user, data.version, data.value)
  )

export const updateLegalSetting = createServerFn({ method: "POST" })
  .middleware([requireOwner])
  .validator(legalChangeSchema)
  .handler(({ context, data }) =>
    changeLegalSetting(context.user, data.version, data.value)
  )

export const restoreSetting = createServerFn({ method: "POST" })
  .middleware([requireOwner])
  .validator(settingRestoreSchema)
  .handler(({ context, data }) => bringSettingBack(context.user, data))
