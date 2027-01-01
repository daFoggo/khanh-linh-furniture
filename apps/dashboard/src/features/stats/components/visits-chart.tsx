import { Button } from "@workspace/ui/components/button"
import { Card, CardContent } from "@workspace/ui/components/card"
import {
  Section,
  SectionHeader,
  SectionTitle,
} from "@workspace/ui/components/section"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@workspace/ui/components/toggle-group"
import { VisuallyHidden } from "@workspace/ui/components/visually-hidden"
import { cn } from "@workspace/ui/lib/utils"
import { useHydrated } from "@tanstack/react-router"
import { type PointerEvent, useState } from "react"

import { m } from "@/paraglide/messages"
import {
  barHeight,
  type Counts,
  fillDay,
  formatNumber,
  nameOfSlot,
  type Slot,
} from "../figures"

const measures = {
  visitors: m.stats_visitors,
  views: m.stats_views,
  asks: m.stats_asks,
}
type Measure = keyof typeof measures
const isMeasure = (value: unknown): value is Measure =>
  value === "visitors" || value === "views" || value === "asks"

const countsText = ({ visitors, views, asks }: Counts) =>
  m.stats_slot({
    visitors: formatNumber(visitors),
    views: formatNumber(views),
    asks: formatNumber(asks),
  })

const isEvery = (step: number, index: number, count: number) =>
  (count === 24 ? index : count - 1 - index) % step === 0

function labelOf(index: number, count: number) {
  const [narrow, wide] =
    count === 7
      ? [1, 1]
      : count === 12
        ? [3, 1]
        : count === 24
          ? [6, 3]
          : [7, 7]
  if (isEvery(narrow, index, count)) return "always"
  return isEvery(wide, index, count) ? "wide" : undefined
}

export function VisitsChart({
  className,
  points,
}: {
  className?: string
  points: (Counts & { at: string })[]
}) {
  const hydrated = useHydrated()
  const [measure, setMeasure] = useState<Measure>("visitors")
  const [pointed, setPointed] = useState<number>()
  const [hasTable, setHasTable] = useState(false)

  const slots = fillDay(points)
  const valueOf = ({ counts }: Slot) => counts?.[measure] ?? 0
  const most = Math.max(...slots.map(valueOf))
  const highest = slots.findIndex((slot) => valueOf(slot) === most)
  const read = pointed ?? (most > 0 ? highest : undefined)
  const slot = read === undefined ? undefined : slots[read]
  const title =
    slots.length === 24
      ? m.stats_chart_hours()
      : slots.length === 12
        ? m.stats_chart_months()
        : m.stats_chart_days()

  const point = (event: PointerEvent<HTMLElement>) => {
    const { left, width } = event.currentTarget.getBoundingClientRect()
    const index = Math.floor(((event.clientX - left) / width) * slots.length)
    setPointed(slots[index]?.counts ? index : undefined)
  }

  return (
    <Card className={className}>
      <CardContent className="flex flex-1 flex-col">
        <Section className="flex-1 gap-4 md:gap-4">
          <SectionHeader className="min-h-8 items-center">
            <SectionTitle size="label">{title}</SectionTitle>
            <ToggleGroup
              aria-label={m.stats_chart_measure()}
              value={[measure]}
              disabled={!hydrated}
              onValueChange={([value]) => {
                if (isMeasure(value)) setMeasure(value)
              }}
              className="gap-1"
            >
              {Object.entries(measures).map(([key, name]) => (
                <ToggleGroupItem key={key} value={key}>
                  {name()}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </SectionHeader>
          <p aria-hidden="true" className="flex min-h-10 flex-col text-sm">
            {slot?.counts ? (
              <>
                <span className="font-semibold">
                  {pointed === undefined
                    ? m.stats_chart_most({ name: nameOfSlot(slot.at).full })
                    : nameOfSlot(slot.at).full}
                </span>
                <span className="text-muted-foreground tabular-nums">
                  {countsText(slot.counts)}
                </span>
              </>
            ) : (
              <span className="text-muted-foreground">
                {m.stats_chart_none()}
              </span>
            )}
          </p>
          <ul
            // oxlint-disable-next-line jsx-a11y/no-redundant-roles -- Safari does not call a list without markers a list, https://bugs.webkit.org/show_bug.cgi?id=170179
            role="list"
            aria-label={title}
            className="flex flex-1 touch-pan-y"
            onPointerMove={point}
            onPointerDown={point}
            onPointerLeave={({ pointerType }) => {
              if (pointerType === "mouse") setPointed(undefined)
            }}
          >
            {slots.map((one, index) => (
              <Column
                key={one.at}
                slot={one}
                height={barHeight(valueOf(one), most)}
                look={
                  pointed === undefined || pointed === index ? "full" : "pale"
                }
                label={labelOf(index, slots.length)}
                hasWeekday={slots.length === 7}
              />
            ))}
          </ul>
          <div>
            <Button
              variant="ghost"
              size="sm"
              className="-ml-4"
              disabled={!hydrated}
              aria-expanded={hasTable}
              onClick={() => setHasTable(!hasTable)}
            >
              {hasTable ? m.stats_table_hide() : m.stats_table_show()}
            </Button>
          </div>
          {hasTable && <SlotsTable label={title} slots={slots} />}
        </Section>
      </CardContent>
    </Card>
  )
}

function Column({
  slot: { at, counts },
  height,
  look,
  label,
  hasWeekday,
}: {
  slot: Slot
  height: number
  look: "full" | "pale"
  label: "always" | "wide" | undefined
  hasWeekday: boolean
}) {
  const { short, full, weekday } = nameOfSlot(at)
  return (
    <li aria-hidden={!counts} className="flex min-w-0 flex-1 flex-col gap-2">
      {counts && (
        <VisuallyHidden>
          {m.stats_slot_named({ name: full, counts: countsText(counts) })}
        </VisuallyHidden>
      )}
      <svg
        aria-hidden="true"
        className="mx-auto min-h-44 w-[calc(100%-2px)] max-w-8 flex-1"
      >
        {counts && (
          <rect width="100%" height="100%" rx="4" className="fill-field" />
        )}
        {height > 0 && (
          <rect
            y={`${100 - height}%`}
            width="100%"
            height="110%"
            rx="4"
            className={cn(
              "transition-[y,opacity] duration-300 ease-expressive",
              look === "full" ? "fill-primary" : "fill-primary opacity-40"
            )}
          />
        )}
      </svg>
      <span
        aria-hidden="true"
        className="flex min-h-4 flex-col items-center text-xs leading-4 whitespace-nowrap text-muted-foreground tabular-nums"
      >
        {label && (
          <span
            className={cn(
              "flex w-0 flex-col items-center",
              label === "wide" && "@max-2xl:hidden"
            )}
          >
            {hasWeekday && <span>{weekday}</span>}
            <span className={cn(hasWeekday && "max-xs:hidden")}>{short}</span>
          </span>
        )}
      </span>
    </li>
  )
}

function SlotsTable({ label, slots }: { label: string; slots: Slot[] }) {
  return (
    <Table aria-label={label}>
      <TableHeader>
        <TableRow>
          <TableHead>{m.stats_time()}</TableHead>
          {Object.entries(measures).map(([key, name]) => (
            <TableHead key={key}>
              <span className="block text-right">{name()}</span>
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {slots.map(
          ({ at, counts }) =>
            counts && (
              <TableRow key={at}>
                <TableHead scope="row" wrap>
                  {nameOfSlot(at).full}
                </TableHead>
                {[counts.visitors, counts.views, counts.asks].map(
                  (value, index) => (
                    <TableCell key={Object.keys(measures)[index]}>
                      <span className="block text-right">
                        {formatNumber(value)}
                      </span>
                    </TableCell>
                  )
                )}
              </TableRow>
            )
        )}
      </TableBody>
    </Table>
  )
}
