import {
  IconAlertCircle,
  IconChartBar,
  IconEye,
  IconMessageCircle,
  IconUsers,
} from "@tabler/icons-react"
import { useQuery, useSuspenseQuery } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"
import { PageHeading } from "@workspace/core/components/page-heading"
import { visitRanges, type VisitRange } from "@workspace/db/visit"
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@workspace/ui/components/alert"
import { Button, ButtonLink } from "@workspace/ui/components/button"
import { ButtonGroup } from "@workspace/ui/components/button-group"
import { Card, CardContent } from "@workspace/ui/components/card"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { Page } from "@workspace/ui/components/page"
import { Spinner } from "@workspace/ui/components/spinner"
import { Status } from "@workspace/ui/components/status"
import { useState } from "react"

import { m } from "@/paraglide/messages"
import { type Stats, statsQuery, watchingQuery } from "../queries"
import { FunnelCard } from "./funnel-card"
import { DevicesCard, PagesCard, ProductsCard, SourcesCard } from "./lists"
import { StatCard } from "./stat-card"
import { VisitsChart } from "./visits-chart"

const rangeNames = {
  today: m.stats_range_today,
  week: m.stats_range_week,
  month: m.stats_range_month,
  year: m.stats_range_year,
}
const emptyTitles = {
  today: m.stats_empty_today,
  week: m.stats_empty_week,
  month: m.stats_empty_month,
  year: m.stats_empty_year,
}
const beforeNames = {
  today: m.stats_before_today,
  week: m.stats_before_week,
  month: m.stats_before_month,
  year: undefined,
}

export function StatsPage({ range }: { range: VisitRange }) {
  const wanted = useQuery(statsQuery(range))
  const [shown, setShown] = useState(range)
  if (shown !== range && wanted.data) setShown(range)
  const { data } = useSuspenseQuery(statsQuery(shown))
  const isWaiting = shown !== range && !wanted.isError

  return (
    <Page>
      <PageHeading title={m.stats_title()} lead={m.stats_lead()}>
        <Watching />
      </PageHeading>
      <nav
        aria-label={m.stats_ranges()}
        className="flex flex-wrap items-center gap-x-4 gap-y-2"
      >
        <ButtonGroup className="grid w-full max-w-lg grid-cols-2 lg:grid-cols-4">
          {visitRanges.map((one) => (
            <ButtonLink
              key={one}
              variant="secondary"
              size="sm"
              render={
                <Link
                  to="/stats"
                  search={{ range: one }}
                  activeOptions={{ exact: true }}
                  aria-current={one === range ? "page" : undefined}
                  resetScroll={false}
                />
              }
            >
              {rangeNames[one]()}
            </ButtonLink>
          ))}
        </ButtonGroup>
        <output className="flex items-center gap-2 text-sm text-muted-foreground max-lg:sr-only">
          {isWaiting && (
            <>
              <Spinner />
              {m.stats_reading({ range: rangeNames[range]() })}
            </>
          )}
        </output>
      </nav>
      {wanted.isError && (
        <Alert variant="destructive">
          <IconAlertCircle aria-hidden="true" />
          <AlertDescription>
            {shown === range
              ? m.stats_failed_again()
              : m.stats_failed_range({
                  wanted: rangeNames[range](),
                  shown: rangeNames[shown](),
                })}
          </AlertDescription>
          <div className="mt-2">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => void wanted.refetch()}
            >
              {m.error_retry()}
            </Button>
          </div>
        </Alert>
      )}
      {data.isFull && (
        <Alert role="note">
          <IconAlertCircle aria-hidden="true" />
          <AlertTitle>{m.stats_full()}</AlertTitle>
          <AlertDescription>{m.stats_full_text()}</AlertDescription>
        </Alert>
      )}
      <div
        aria-busy={isWaiting}
        className="@container transition-opacity aria-busy:opacity-60"
      >
        {data.total.visitors === 0 ? (
          <NothingYet range={shown} />
        ) : (
          <Numbers key={shown} range={shown} stats={data} />
        )}
      </div>
    </Page>
  )
}

function Watching() {
  const { data, isError } = useQuery(watchingQuery)
  const text = isError
    ? m.stats_watching_failed()
    : data === undefined
      ? m.stats_watching_pending()
      : data === 0
        ? m.stats_watching_none()
        : m.stats_watching({ count: data })
  return (
    <div className="text-sm">
      <Status variant={data && !isError ? "on" : "off"}>{text}</Status>
    </div>
  )
}

function NothingYet({ range }: { range: VisitRange }) {
  return (
    <Card>
      <CardContent>
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <IconChartBar aria-hidden="true" />
            </EmptyMedia>
            <EmptyTitle>{emptyTitles[range]()}</EmptyTitle>
            <EmptyDescription>{m.stats_empty_text()}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      </CardContent>
    </Card>
  )
}

function Numbers({ range, stats }: { range: VisitRange; stats: Stats }) {
  const { total, before } = stats
  const beforeName = beforeNames[range]?.()
  return (
    <div className="grid grid-cols-1 gap-4 @xs:grid-cols-2 @2xl:grid-cols-6 @2xl:gap-6">
      <div className="grid grid-cols-1 gap-4 @xs:col-span-2 @xs:grid-cols-2 @2xl:col-span-6 @2xl:grid-cols-3 @2xl:gap-6">
        <StatCard
          className="@xs:col-span-2 @2xl:col-span-1"
          label={m.stats_visitors()}
          icon={<IconUsers />}
          shape="cookie9"
          tone="sky"
          value={total.visitors}
          before={before?.visitors}
          beforeName={beforeName}
          note={range === "today" ? undefined : m.stats_visitors_note()}
        />
        <StatCard
          label={m.stats_views()}
          icon={<IconEye />}
          shape="clover"
          tone="butter"
          value={total.views}
          before={before?.views}
          beforeName={beforeName}
        />
        <StatCard
          label={m.stats_asks()}
          icon={<IconMessageCircle />}
          shape="sunny"
          tone="leaf"
          value={total.asks}
          before={before?.asks}
          beforeName={beforeName}
        />
      </div>
      <VisitsChart
        className="@xs:col-span-2 @2xl:col-span-6 @4xl:col-span-4"
        points={stats.chart}
      />
      <FunnelCard
        className="@xs:col-span-2 @2xl:col-span-6 @4xl:col-span-2"
        funnel={stats.funnel}
      />
      <PagesCard
        className="@xs:col-span-2 @2xl:col-span-3"
        pages={stats.pages}
      />
      <ProductsCard
        className="@xs:col-span-2 @2xl:col-span-3"
        products={stats.products}
      />
      <SourcesCard
        className="@xs:col-span-2 @2xl:col-span-3"
        sources={stats.sources}
        visitors={total.visitors}
      />
      <DevicesCard
        className="self-start @xs:col-span-2 @2xl:col-span-3"
        devices={stats.devices}
        visitors={total.visitors}
      />
    </div>
  )
}
