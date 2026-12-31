import { publicPage } from "@/lib/seo"
import { insideSentence } from "@/lib/text"
import { m } from "@/paraglide/messages"
import { canonicalPath } from "./filters"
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

export function catalogueHead({
  loai,
  search,
  found,
}: {
  loai?: string
  search: ListSearch
  found?: { total: number; kindName?: string }
}) {
  const name = titleOf(loai, found?.kindName)
  const title =
    search.trang > 1
      ? m.products_page({ title: name, page: search.trang })
      : name
  if (!found || found.total === 0) return { meta: [{ title }] }
  return publicPage({
    path: canonicalPath(loai ? `/danh-muc/${loai}` : "/danh-muc", search),
    title,
    description: m.products_description({ title: name, count: found.total }),
  })
}
