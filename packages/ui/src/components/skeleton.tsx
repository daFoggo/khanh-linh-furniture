import { cn } from "@workspace/ui/lib/utils"

function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      className={cn("animate-pulse rounded-md bg-muted", className)}
      {...props}
    />
  )
}

/* Two lines in place of text that is on its way. */
function SkeletonText({ label }: { label: string }) {
  return (
    <output
      data-slot="skeleton-text"
      aria-label={label}
      className="flex w-full flex-col gap-2"
    >
      <Skeleton className="h-4 w-1/3" />
      <Skeleton className="h-4 w-full" />
    </output>
  )
}

export { Skeleton, SkeletonText }
