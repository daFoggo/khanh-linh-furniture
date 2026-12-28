import { cn } from "@workspace/ui/lib/utils"

/* The breakpoints grow with the text, so a phone with text at 200% gets one column. */
function ProductGrid({ className, ...props }: React.ComponentProps<"ul">) {
  return (
    <ul
      // oxlint-disable-next-line jsx-a11y/no-redundant-roles -- Safari does not call a list without markers a list, https://bugs.webkit.org/show_bug.cgi?id=170179
      role="list"
      data-slot="product-grid"
      className={cn(
        "@container grid grid-cols-1 gap-x-gap gap-y-7 min-[20rem]:grid-cols-2 md:grid-cols-4 md:gap-y-10",
        className
      )}
      {...props}
    />
  )
}

export { ProductGrid }
