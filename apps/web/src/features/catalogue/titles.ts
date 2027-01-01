import type { SharePath } from "@workspace/db/photo-sizes"

import { shareImage } from "@/lib/photo"
import { breadcrumbs, publicPage, titled } from "@/lib/seo"
import type { PublicPage } from "@/lib/seo"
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

export function describeCatalogue(
  { loai, ...search }: { loai?: string } & ListSearch,
  found: { total: number; kindName?: string; sharePath?: SharePath | null }
): PublicPage | null {
  const { total, kindName, sharePath } = found
  if (total === 0) return null
  const name = titleOf(loai, kindName)
  const page = search.trang
  const address = loai ? (`/danh-muc/${loai}` as const) : "/danh-muc"
  const [title = name, description = ""] = wordsOf(loai, total, kindName)
  const [beforeColon = title] = title.split(":")
  return {
    path: canonicalPath(address, search),
    title: titled(
      page > 1 ? m.products_page({ title: beforeColon, page }) : title
    ),
    description:
      page > 1 ? m.seo_page_description({ description, page }) : description,
    image: sharePath ? shareImage(sharePath, name) : undefined,
    facts: [breadcrumbs({ name, path: address })],
  }
}

export function catalogueHead({
  loai,
  trang,
  found,
}: {
  loai?: string
  trang: number
  found?: { page: PublicPage | null; kindName?: string }
}) {
  if (found?.page) return publicPage(found.page)
  const name = titleOf(loai, found?.kindName)
  const title = trang > 1 ? m.products_page({ title: name, page: trang }) : name
  return { meta: [{ title }] }
}
