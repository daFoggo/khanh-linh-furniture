import { PageHeading } from "@workspace/core/components/page-heading"
import { Page } from "@workspace/ui/components/page"
import type { ReactNode } from "react"

import { LanguageSwitch } from "./language-switch"

export function EntryPage({
  back,
  title,
  lead,
  children,
}: {
  back?: ReactNode
  title: string
  lead?: string
  children: ReactNode
}) {
  return (
    <Page size="md">
      {back && <div className="-mb-2 -ml-3.75 md:-mb-4">{back}</div>}
      <PageHeading title={title} lead={lead} />
      {children}
      <LanguageSwitch />
    </Page>
  )
}
