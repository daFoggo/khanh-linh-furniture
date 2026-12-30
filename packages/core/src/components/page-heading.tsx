import { useHydrated } from "@tanstack/react-router"
import {
  PageDescription,
  PageHeader,
  PageIntro,
  PageTitle,
} from "@workspace/ui/components/page"
import { useCallback, useState } from "react"
import type { ComponentProps, ReactNode } from "react"

export function PageHeading({
  title,
  lead,
  size,
  children,
}: {
  title: string
  lead?: string
  size?: ComponentProps<typeof PageTitle>["size"]
  children?: ReactNode
}) {
  const hydrated = useHydrated()
  const [cameByLink] = useState(hydrated)
  const focusNewPage = useCallback(
    (heading: HTMLHeadingElement | null) => {
      if (cameByLink) heading?.focus({ preventScroll: true })
    },
    [cameByLink]
  )

  return (
    <PageHeader>
      <PageIntro>
        <PageTitle ref={focusNewPage} size={size}>
          {title}
        </PageTitle>
        {lead && <PageDescription>{lead}</PageDescription>}
      </PageIntro>
      {children}
    </PageHeader>
  )
}
