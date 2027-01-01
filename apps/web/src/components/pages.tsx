import { Link } from "@tanstack/react-router"
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@workspace/ui/components/pagination"

import { pagesAround } from "@/lib/pages-around"
import { m } from "@/paraglide/messages"

const pageLink = (page: number) => (
  <Link
    to="."
    search={(search) => ({ ...search, trang: page })}
    activeOptions={{ exact: true }}
  />
)

export function Pages({ page, last }: { page: number; last: number }) {
  if (last === 1) return null
  return (
    <Pagination aria-label={m.pages_label()}>
      <PaginationContent>
        {page > 1 && (
          <PaginationItem>
            <PaginationPrevious
              aria-label={m.pages_previous()}
              render={pageLink(page - 1)}
            />
          </PaginationItem>
        )}
        {pagesAround(page, last).map((one, index, all) => (
          <PaginationItem key={one ?? `after ${all[index - 1]}`}>
            {one === null ? (
              <PaginationEllipsis />
            ) : (
              <PaginationLink
                isActive={one === page}
                aria-label={m.pages_go({ page: one })}
                render={pageLink(one)}
              >
                {one}
              </PaginationLink>
            )}
          </PaginationItem>
        ))}
        {page < last && (
          <PaginationItem>
            <PaginationNext
              aria-label={m.pages_next()}
              render={pageLink(page + 1)}
            />
          </PaginationItem>
        )}
      </PaginationContent>
    </Pagination>
  )
}
