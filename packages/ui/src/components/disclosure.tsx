import { IconPlus } from "@tabler/icons-react"
import { cn } from "@workspace/ui/lib/utils"

/* A question that opens its answer, also without JavaScript. The same `name` on several leaves one open at a time. */
function Disclosure({ className, ...props }: React.ComponentProps<"details">) {
  return (
    <details
      data-slot="disclosure"
      className={cn(
        "group/disclosure border-b border-transparent details-content:h-0 details-content:overflow-y-clip open:details-content:h-auto motion-safe:details-content:transition-[height,content-visibility] motion-safe:details-content:transition-discrete motion-safe:details-content:duration-300 motion-safe:details-content:ease-expressive",
        className
      )}
      {...props}
    />
  )
}

function DisclosureTitle({
  className,
  children,
  ...props
}: React.ComponentProps<"summary">) {
  return (
    <summary
      data-slot="disclosure-title"
      className={cn(
        "flex cursor-pointer list-none items-center justify-between gap-4 rounded-lg py-5 text-lg leading-snug font-semibold underline-offset-4 hover:underline [&::-webkit-details-marker]:hidden",
        className
      )}
      {...props}
    >
      <span className="min-w-0 wrap-anywhere">{children}</span>
      <IconPlus
        aria-hidden="true"
        className="size-6 shrink-0 transition-[rotate] duration-300 ease-bouncy group-open/disclosure:rotate-45"
      />
    </summary>
  )
}

function DisclosureContent({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="disclosure-content"
      className={cn(
        "max-w-prose pr-10 pb-6 wrap-anywhere whitespace-pre-line text-muted-foreground",
        className
      )}
      {...props}
    />
  )
}

export { Disclosure, DisclosureTitle, DisclosureContent }
