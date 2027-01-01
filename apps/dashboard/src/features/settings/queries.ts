import { mutationOptions, queryOptions } from "@tanstack/react-query"

import { readAgain } from "@/lib/read-again"
import {
  getOldSetting,
  getSettingHistory,
  getSettings,
  restoreSetting,
  updateLegalSetting,
  updatePolicySetting,
  updateSellerSetting,
} from "./functions"
import type {
  LegalChange,
  PolicyChange,
  SellerChange,
  SettingKey,
  SettingRestore,
  SettingVersion,
} from "./schemas"

export const settingsQuery = queryOptions({
  queryKey: ["settings"],
  queryFn: () => getSettings(),
})

export const settingHistoryQuery = (key: SettingKey) =>
  queryOptions({
    queryKey: ["settings", key, "history"],
    queryFn: () => getSettingHistory({ data: { key } }),
    staleTime: 0,
  })

export const oldSettingQuery = ({ key, version }: SettingVersion) =>
  queryOptions({
    queryKey: ["settings", key, "history", version],
    queryFn: () => getOldSetting({ data: { key, version } }),
  })

export const updatePolicyMutation = mutationOptions({
  mutationFn: (data: PolicyChange) => updatePolicySetting({ data }),
  onSettled: (_data, error, _input, _result, { client }) =>
    readAgain(client, error),
})

export const updateSellerMutation = mutationOptions({
  mutationFn: (data: SellerChange) => updateSellerSetting({ data }),
  onSettled: (_data, error, _input, _result, { client }) =>
    readAgain(client, error),
})

export const updateLegalMutation = mutationOptions({
  mutationFn: (data: LegalChange) => updateLegalSetting({ data }),
  onSettled: (_data, error, _input, _result, { client }) =>
    readAgain(client, error),
})

export const restoreSettingMutation = mutationOptions({
  mutationFn: (data: SettingRestore) => restoreSetting({ data }),
  onSettled: (_data, error, _input, _result, { client }) =>
    readAgain(client, error),
})
