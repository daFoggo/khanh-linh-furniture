import { cn } from "@workspace/ui/lib/utils"

/* The breakpoints grow with the text, so a phone with text at 200% gets one column. A last one that stands alone on a phone fills its row. `columns={1}` is one product across the whole width. `columns={3}` stands in a `Section` with a tone: on a phone it is one row that scrolls to the edge of the block. */
function ProductGrid({
  className,
  columns = 4,
  ...props
}: React.ComponentProps<"ul"> & { columns?: 1 | 3 | 4 }) {
  return (
    <ul
      // oxlint-disable-next-line jsx-a11y/no-redundant-roles -- Safari does not call a list without markers a list, https://bugs.webkit.org/show_bug.cgi?id=170179
      role="list"
      data-slot="product-grid"
      className={cn(
        "@container gap-x-gap gap-y-7 md:grid md:gap-y-10",
        columns === 3
          ? "-mx-inset flex snap-x scroll-px-inset scrollbar-none overflow-x-auto overscroll-x-contain px-inset *:w-[62%] *:min-w-min *:shrink-0 *:snap-start md:mx-0 md:grid-cols-3 md:overflow-visible md:px-0 md:*:w-auto"
          : "grid grid-cols-1 max-lg:has-data-[slot=price-was]:**:data-[slot=price]:min-h-13 min-[20rem]:grid-cols-2 min-[20rem]:max-md:*:last:odd:col-span-full md:grid-cols-4",
        columns === 1 &&
          "md:grid-cols-1 md:**:data-[slot=product-tile-media]:aspect-5/2",
        className
      )}
      {...props}
    />
  )
}

export { ProductGrid }
