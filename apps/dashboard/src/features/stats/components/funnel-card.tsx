import { Card, CardContent } from "@workspace/ui/components/card"
import { Note } from "@workspace/ui/components/facts"
import {
  Section,
  SectionHeader,
  SectionTitle,
} from "@workspace/ui/components/section"

import { m } from "@/paraglide/messages"
import { barHeight, formatNumber, percentText, shareOf } from "../figures"
import type { Stats } from "../queries"

export function FunnelCard({
  className,
  funnel: { visited, viewed, asked },
}: {
  className?: string
  funnel: Stats["funnel"]
}) {
  const steps = [
    { name: m.stats_funnel_visited(), count: visited },
    {
      name: m.stats_funnel_viewed(),
      count: viewed,
      share: m.stats_funnel_of_visited({
        percent: percentText(shareOf(viewed, visited)),
      }),
    },
    {
      name: m.stats_funnel_asked(),
      count: asked,
      share:
        viewed > 0 &&
        m.stats_funnel_of_viewed({
          percent: percentText(shareOf(asked, viewed)),
        }),
    },
  ]
  return (
    <Card className={className}>
      <CardContent className="flex flex-1 flex-col">
        <Section className="flex-1 gap-5 md:gap-5">
          <div className="flex flex-col gap-1">
            <SectionHeader className="min-h-8 items-center">
              <SectionTitle size="label">{m.stats_funnel()}</SectionTitle>
            </SectionHeader>
            <Note>{m.stats_funnel_note()}</Note>
          </div>
          <ol className="flex max-h-80 flex-1 flex-col justify-around gap-5">
            {steps.map(({ name, count, share }) => (
              <li key={name} className="flex flex-col gap-2">
                <div className="flex items-end justify-between gap-3">
                  <span className="min-w-0 text-sm leading-snug font-medium">
                    {name}
                  </span>
                  <span className="text-xl leading-none font-semibold">
                    {formatNumber(count)}
                  </span>
                </div>
                <div
                  aria-hidden="true"
                  className="h-3 overflow-hidden rounded-full bg-field"
                >
                  <div
                    className="h-full rounded-full bg-primary forced-colors:bg-[CanvasText]"
                    style={{ width: `${barHeight(count, visited)}%` }}
                  />
                </div>
                {share && <Note>{share}</Note>}
              </li>
            ))}
          </ol>
        </Section>
      </CardContent>
    </Card>
  )
}
