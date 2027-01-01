import { useSuspenseQuery } from "@tanstack/react-query"
import { PageHeading } from "@workspace/core/components/page-heading"
import { Alert, AlertDescription } from "@workspace/ui/components/alert"
import { Page } from "@workspace/ui/components/page"
import { useState } from "react"

import { useWork } from "@/components/use-work"
import { m } from "@/paraglide/messages"
import { settingsQuery } from "../queries"
import type { SettingKey } from "../schemas"
import {
  LegalSettingsCard,
  PolicySettingsCard,
  SellerSettingsCard,
} from "./setting-forms"
import { SettingHistoryDialog } from "./setting-history"

const titles: Record<SettingKey, () => string> = {
  policy: m.settings_policy_title,
  seller: m.settings_seller_title,
  legal: m.settings_legal_title,
}

export function SettingsPage() {
  const { data } = useSuspenseQuery(settingsQuery)
  const [resets, setResets] = useState<Record<SettingKey, number>>({
    policy: 0,
    seller: 0,
    legal: 0,
  })
  const bumpReset = (key: SettingKey) => {
    setResets((current) => ({
      policy: current.policy + (key === "policy" ? 1 : 0),
      seller: current.seller + (key === "seller" ? 1 : 0),
      legal: current.legal + (key === "legal" ? 1 : 0),
    }))
  }
  const [workWindow, open] = useWork((key: SettingKey, onClose) => (
    <SettingHistoryDialog
      settingKey={key}
      title={titles[key]()}
      onRestored={() => {
        bumpReset(key)
      }}
      onClose={onClose}
    />
  ))

  return (
    <Page>
      <PageHeading title={m.settings_title()} lead={m.settings_lead()} />
      {!data.settings ? (
        <Alert variant="destructive">
          <AlertDescription>
            {m.settings_unusable({ keys: data.unusable.join(", ") })}
          </AlertDescription>
        </Alert>
      ) : (
        <div className="flex flex-col gap-6">
          <PolicySettingsCard
            key={`policy-${resets.policy}`}
            entry={data.settings.policy}
            onHistory={() => {
              open("policy")
            }}
          />
          <SellerSettingsCard
            key={`seller-${resets.seller}`}
            entry={data.settings.seller}
            onHistory={() => {
              open("seller")
            }}
          />
          <LegalSettingsCard
            key={`legal-${resets.legal}`}
            entry={data.settings.legal}
            onHistory={() => {
              open("legal")
            }}
          />
        </div>
      )}
      {workWindow}
    </Page>
  )
}
