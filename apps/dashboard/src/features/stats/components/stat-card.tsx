import {
  IconArrowDownRight,
  IconArrowRight,
  IconArrowUpRight,
} from "@tabler/icons-react"
import { Card, CardContent } from "@workspace/ui/components/card"
import { Note } from "@workspace/ui/components/facts"
import { Shape, type ShapeName } from "@workspace/ui/components/shape"
import { type Tone, tones } from "@workspace/ui/lib/tone"
import { cn } from "@workspace/ui/lib/utils"
import type { ReactNode } from "react"

import { m } from "@/paraglide/messages"
import { changeOf, formatNumber } from "../figures"

export function StatCard({
  className,
  label,
  icon,
  shape,
  tone,
  value,
  before,
  beforeName,
  note,
}: {
  className?: string
  label: string
  icon: ReactNode
  shape: ShapeName
  tone: Tone
  value: number
  before: number | undefined
  beforeName: string | undefined
  note?: string
}) {
  const change = before === undefined ? undefined : changeOf(value, before)
  return (
    <Card className={className}>
      <CardContent className="flex flex-col gap-2">
        <div className="flex items-center gap-2.5">
          <span
            aria-hidden="true"
            className={cn(
              "relative isolate grid size-9 shrink-0 place-items-center *:[svg]:size-4.5",
              tones[tone]
            )}
          >
            <Shape shape={shape} />
            {icon}
          </span>
          <h2 className="text-sm leading-snug font-medium">{label}</h2>
        </div>
        <p className="text-3xl leading-tight font-semibold tracking-tight wrap-anywhere">
          {formatNumber(value)}
        </p>
        {change !== undefined && beforeName && (
          <Change percent={change} before={beforeName} />
        )}
        {note && <Note>{note}</Note>}
      </CardContent>
    </Card>
  )
}

function Change({ percent, before }: { percent: number; before: string }) {
  const Icon =
    percent === 0
      ? IconArrowRight
      : percent > 0
        ? IconArrowUpRight
        : IconArrowDownRight
  const size = formatNumber(Math.abs(percent))
  return (
    <p className="flex gap-1.5 text-sm leading-snug">
      <Icon
        aria-hidden="true"
        className={cn(
          "size-5 shrink-0",
          percent > 0 ? "text-success" : "text-muted-foreground"
        )}
      />
      {percent === 0
        ? m.stats_same({ before })
        : percent > 0
          ? m.stats_up({ percent: size, before })
          : m.stats_down({ percent: size, before })}
    </p>
  )
}
