import {
  IconDeviceDesktop,
  IconDeviceMobile,
  IconDeviceTablet,
} from "@tabler/icons-react"
import { Link, useHydrated } from "@tanstack/react-router"
import { Card, CardContent } from "@workspace/ui/components/card"
import { Note } from "@workspace/ui/components/facts"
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
import { type Tone, tones } from "@workspace/ui/lib/tone"
import { cn } from "@workspace/ui/lib/utils"
import { type ReactNode, useState } from "react"

import { m } from "@/paraglide/messages"
import { barHeight, formatNumber, percentText, shareOf } from "../figures"
import type { Stats } from "../queries"

type Row = { key: string; name: ReactNode; size: number; cells: string[] }

function RankCard({
  className,
  title,
  tone,
  action,
  columns,
  rows,
  empty,
}: {
  className?: string
  title: string
  tone: Tone
  action?: ReactNode
  columns: [string, string, string]
  rows: Row[]
  empty?: string
}) {
  const most = Math.max(0, ...rows.map(({ size }) => size))
  const [nameColumn, ...numberColumns] = columns
  return (
    <Card className={className}>
      <CardContent>
        <Section className={cn("gap-3 md:gap-3", tones[tone])}>
          <SectionHeader className="min-h-8 items-center">
            <SectionTitle size="label">{title}</SectionTitle>
            {action}
          </SectionHeader>
          {rows.length === 0 ? (
            <Note>{empty}</Note>
          ) : (
            <Table aria-label={title}>
              <TableHeader>
                <TableRow>
                  <TableHead>{nameColumn}</TableHead>
                  {numberColumns.map((column) => (
                    <TableHead key={column}>
                      <span className="block text-right">{column}</span>
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map(({ key, name, size, cells }) => (
                  <TableRow key={key}>
                    <TableHead scope="row" wrap className="w-full">
                      <span
                        aria-hidden="true"
                        className="absolute inset-y-0.5 left-0 -z-1 rounded-lg bg-tone"
                        style={{ width: `${barHeight(size, most)}%` }}
                      />
                      {name}
                    </TableHead>
                    {cells.map((cell, index) => (
                      <TableCell key={numberColumns[index]}>
                        <span className="block text-right">{cell}</span>
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Section>
      </CardContent>
    </Card>
  )
}

const pageNames = new Map([
  ["/", m.stats_page_home],
  ["/danh-muc", m.stats_page_catalogue],
  ["/danh-muc/ban-chay", m.stats_page_best],
  ["/danh-muc/dang-giam", m.stats_page_sale],
  ["/tim-kiem", m.stats_page_search],
  ["/theo-phong", m.stats_page_rooms],
  ["/bai-viet", m.stats_page_posts],
  ["/ho-tro", m.stats_page_help],
  ["/da-luu", m.stats_page_saved],
])

const pageKinds = {
  product: undefined,
  category: m.stats_kind_category,
  room: m.stats_kind_room,
  post: m.stats_kind_post,
}

export function PagesCard({
  className,
  pages,
}: {
  className?: string
  pages: Stats["pages"]
}) {
  return (
    <RankCard
      className={className}
      title={m.stats_pages()}
      tone="butter"
      columns={[m.stats_page(), m.stats_views(), m.stats_visitors()]}
      empty={m.stats_pages_empty()}
      rows={pages.map(({ key, kind, name, views, visitors }) => ({
        key,
        name: (
          <span className="flex flex-wrap gap-x-2">
            <span className={cn(!name && "line-clamp-4")} title={key}>
              {name ?? pageNames.get(key)?.() ?? key}
            </span>
            {kind && pageKinds[kind] && (
              <span className="font-normal text-muted-foreground">
                {pageKinds[kind]()}
              </span>
            )}
          </span>
        ),
        size: views,
        cells: [formatNumber(views), formatNumber(visitors)],
      }))}
    />
  )
}

const orders = {
  views: m.stats_products_views,
  asks: m.stats_products_asks,
}
type Order = keyof typeof orders
const listLength = 10

export function ProductsCard({
  className,
  products,
}: {
  className?: string
  products: Stats["products"]
}) {
  const hydrated = useHydrated()
  const [order, setOrder] = useState<Order>("views")
  return (
    <RankCard
      className={className}
      title={m.stats_products()}
      tone={order === "views" ? "butter" : "leaf"}
      action={
        products.length > 0 && (
          <ToggleGroup
            aria-label={m.stats_products_order()}
            value={[order]}
            disabled={!hydrated}
            onValueChange={([value]) => {
              if (value === "views" || value === "asks") setOrder(value)
            }}
            className="gap-1"
          >
            {Object.entries(orders).map(([key, name]) => (
              <ToggleGroupItem key={key} value={key}>
                {name()}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        )
      }
      columns={[m.stats_product(), m.stats_views(), m.stats_asks()]}
      empty={
        products.length === 0
          ? m.stats_products_empty()
          : m.stats_products_unasked()
      }
      rows={products
        .filter((product) => product[order] > 0)
        .toSorted((a, b) => b[order] - a[order])
        .slice(0, listLength)
        .map((product) => ({
          key: String(product.id),
          name: (
            <Link
              to="/products/$id"
              params={{ id: String(product.id) }}
              className="hover:underline"
            >
              {product.name}
            </Link>
          ),
          size: product[order],
          cells: [formatNumber(product.views), formatNumber(product.asks)],
        }))}
    />
  )
}

const visitorCells = (count: number, visitors: number) => [
  formatNumber(count),
  percentText(shareOf(count, visitors)),
]

export function SourcesCard({
  className,
  sources,
  visitors,
}: {
  className?: string
  sources: Stats["sources"]
  visitors: number
}) {
  return (
    <RankCard
      className={className}
      title={m.stats_sources()}
      tone="sky"
      columns={[m.stats_source(), m.stats_visitors(), m.stats_share()]}
      rows={sources.map((source) => ({
        key: source.key,
        name: source.key || m.stats_source_direct(),
        size: source.visitors,
        cells: visitorCells(source.visitors, visitors),
      }))}
    />
  )
}

const devicesByKey = new Map([
  ["phone", { name: m.stats_device_phone, Icon: IconDeviceMobile }],
  ["tablet", { name: m.stats_device_tablet, Icon: IconDeviceTablet }],
  ["desktop", { name: m.stats_device_desktop, Icon: IconDeviceDesktop }],
])

export function DevicesCard({
  className,
  devices,
  visitors,
}: {
  className?: string
  devices: Stats["devices"]
  visitors: number
}) {
  return (
    <RankCard
      className={className}
      title={m.stats_devices()}
      tone="sky"
      columns={[m.stats_device(), m.stats_visitors(), m.stats_share()]}
      rows={devices
        .toSorted((a, b) => b.visitors - a.visitors)
        .flatMap((device) => {
          const known = devicesByKey.get(device.key)
          if (!known) return []
          return {
            key: device.key,
            name: (
              <span className="flex items-center gap-2">
                <known.Icon aria-hidden="true" className="size-5 shrink-0" />
                {known.name()}
              </span>
            ),
            size: device.visitors,
            cells: visitorCells(device.visitors, visitors),
          }
        })}
    />
  )
}
