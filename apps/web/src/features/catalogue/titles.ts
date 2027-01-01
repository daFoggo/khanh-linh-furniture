import type { SharePath } from "@workspace/db/photo-sizes"

import { shareImage } from "@/lib/photo"
import { breadcrumbs, publicPage, titled } from "@/lib/seo"
import { insideSentence } from "@/lib/text"
import { m } from "@/paraglide/messages"
import { canonicalPath } from "./address"
import type { ListSearch } from "./address"

function titleOf(loai: string | undefined, kindName?: string) {
  if (loai === "ban-chay") return m.nav_best_sellers()
  if (loai === "dang-giam") return m.nav_on_sale()
  return kindName ?? m.products_title()
}

export function headingOf(
  total: number,
  loai: string | undefined,
  kindName?: string
) {
  if (total === 0) return titleOf(loai, kindName)
  if (loai === "ban-chay") return m.products_best({ count: total })
  if (loai === "dang-giam") return m.home_sale({ count: total })
  return m.products_models({
    count: total,
    kind: kindName ? insideSentence(kindName) : m.products_any(),
  })
}

const kindTitles: Record<string, () => string> = {
  sofa: m.seo_sofa_title,
  ghe: m.seo_ghe_title,
  ban: m.seo_ban_title,
  giuong: m.seo_giuong_title,
  tu: m.seo_tu_title,
  den: m.seo_den_title,
  khac: m.seo_khac_title,
}

function wordsOf(loai: string | undefined, count: number, kindName = "") {
  if (!loai) return [m.seo_all_title(), m.seo_all_description({ count })]
  if (loai === "ban-chay")
    return [m.seo_best_title(), m.seo_best_description({ count })]
  if (loai === "dang-giam")
    return [m.seo_sale_title(), m.seo_sale_description({ count })]
  return [
    kindTitles[loai]?.() ?? kindName,
    loai === "khac"
      ? m.seo_khac_description({ count })
      : m.seo_kind_description({ count, kind: insideSentence(kindName) }),
  ]
}

export function catalogueHead({
  loai,
  search,
  found,
}: {
  loai?: string
  search: ListSearch
  found?: { total: number; kindName?: string; sharePath: SharePath | null }
}) {
  const name = titleOf(loai, found?.kindName)
  const page = search.trang
  if (!found || found.total === 0) {
    const title = page > 1 ? m.products_page({ title: name, page }) : name
    return { meta: [{ title }] }
  }
  const address = loai ? (`/danh-muc/${loai}` as const) : "/danh-muc"
  const [title = name, description = ""] = wordsOf(
    loai,
    found.total,
    found.kindName
  )
  const [beforeColon = title] = title.split(":")
  return publicPage({
    path: canonicalPath(address, search),
    title: titled(
      page > 1 ? m.products_page({ title: beforeColon, page }) : title
    ),
    description:
      page > 1 ? m.seo_page_description({ description, page }) : description,
    image: found.sharePath ? shareImage(found.sharePath, name) : undefined,
    facts: [breadcrumbs({ name, path: address })],
  })
}
