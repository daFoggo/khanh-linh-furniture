import * as React from "react"
import { cn } from "@workspace/ui/lib/utils"

/* The window reaches this far on one side, so a jump past an element is seen too. */
const FAR = "100000px"

/* A bar of ink that floats at the foot of the window, as the last child of `Page`. It comes once `after` has gone past the top and leaves at the end of the page, so it takes no room and covers nothing for good. It is away without JavaScript and in a low window. */
function Dock({
  className,
  after,
  ...props
}: React.ComponentProps<"section"> & {
  "aria-label": string
  after: React.RefObject<HTMLElement | null>
}) {
  const end = React.useRef<HTMLDivElement>(null)
  const [isPast, setIsPast] = React.useState(false)
  const [isAtEnd, setIsAtEnd] = React.useState(false)
  React.useEffect(() => {
    if (!after.current || !end.current) return
    const past = new IntersectionObserver(
      ([entry]) => setIsPast(!entry?.isIntersecting),
      { rootMargin: `0px 0px ${FAR} 0px` }
    )
    const last = new IntersectionObserver(
      ([entry]) => setIsAtEnd(Boolean(entry?.isIntersecting)),
      { rootMargin: `${FAR} 0px 0px 0px` }
    )
    past.observe(after.current)
    last.observe(end.current)
    return () => {
      past.disconnect()
      last.disconnect()
    }
  }, [after])
  return (
    <>
      <div className="sticky bottom-[max(--spacing(3),env(safe-area-inset-bottom))] z-30 -mt-6 h-0 low:hidden">
        <section
          data-slot="dock"
          inert={!isPast || isAtEnd}
          className={cn(
            "absolute inset-x-0 bottom-0 mx-auto flex w-full max-w-3xl flex-wrap items-center gap-x-4 gap-y-2 rounded-card surface-inverse p-3 transition-[opacity,translate] duration-200 ease-out inert:translate-y-4 inert:opacity-0",
            className
          )}
          {...props}
        />
      </div>
      <div ref={end} className="-mt-6" />
    </>
  )
}

/* What the bar is about, on one line: the page above says it in full. */
function DockTitle({ className, ...props }: React.ComponentProps<"p">) {
  return (
    <p
      data-slot="dock-title"
      className={cn("truncate text-base font-semibold", className)}
      {...props}
    />
  )
}

/* The end of a list on a phone: it stays at the foot of the window until the list is over. Wider, and in a low window, it is only the end of the list. */
function ListFoot({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="list-foot"
      className={cn(
        "sticky bottom-0 z-10 -mx-pad flex flex-col gap-3 bg-background px-pad pt-1 pb-[max(--spacing(3),env(safe-area-inset-bottom))] before:pointer-events-none before:absolute before:inset-x-0 before:bottom-full before:h-8 before:bg-linear-to-t before:from-background md:static md:mx-0 md:p-0 md:before:hidden low:static low:before:hidden",
        className
      )}
      {...props}
    />
  )
}

export { Dock, DockTitle, ListFoot }
