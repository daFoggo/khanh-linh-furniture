import { setResponseHeader } from "@tanstack/react-start/server"
import { orUnavailable } from "@workspace/auth/unavailable"
import { ApiError } from "@workspace/core/errors/api-error"
import { db } from "@workspace/db/instance"
import type { SettingKey, Settings } from "@workspace/db/settings"
import {
  listSettingsAdmin,
  readOldSetting,
  readSettingHistory,
  restoreSetting,
  saveSetting,
} from "@workspace/db/settings-reader"
import type { User } from "@workspace/db/user"

import type { SettingRestore, SettingVersion } from "./schemas"

const unreadable = () => new ApiError(422, { code: "unreadable" })

export function readAdminSettings() {
  setResponseHeader("Cache-Control", "private, no-store")
  return orUnavailable(() => listSettingsAdmin(db))
}

export async function readSettingHistoryByKey(key: SettingKey) {
  setResponseHeader("Cache-Control", "private, no-store")
  const rows = await orUnavailable(() => readSettingHistory(db, key))
  if (!rows) throw unreadable()
  return rows
}

export async function readOldSettingByKey({ key, version }: SettingVersion) {
  setResponseHeader("Cache-Control", "private, no-store")
  const data = await orUnavailable(() => readOldSetting(db, key, version))
  if (!data) throw unreadable()
  return data
}

async function save(
  run: () => Promise<number | "stale" | "unreadable">
): Promise<void> {
  const result = await orUnavailable(run)
  if (result === "stale") throw new ApiError(409, { code: "stale" })
  if (result === "unreadable") throw unreadable()
}

export const changePolicySetting = (
  user: User,
  version: number,
  value: Settings["policy"]
) => save(() => saveSetting(db, { key: "policy", version }, value, user.id))

export const changeSellerSetting = (
  user: User,
  version: number,
  value: Settings["seller"]
) => save(() => saveSetting(db, { key: "seller", version }, value, user.id))

export const changeLegalSetting = (
  user: User,
  version: number,
  value: Settings["legal"]
) => save(() => saveSetting(db, { key: "legal", version }, value, user.id))

export const bringSettingBack = (user: User, change: SettingRestore) =>
  save(() => restoreSetting(db, change, user.id))
