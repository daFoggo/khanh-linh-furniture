import { cn } from "@workspace/ui/lib/utils"

/* Short lines, each with an icon in front. */
function Points({ className, ...props }: React.ComponentProps<"ul">) {
  return (
    <ul
      // oxlint-disable-next-line jsx-a11y/no-redundant-roles -- Safari does not call a list without markers a list, https://bugs.webkit.org/show_bug.cgi?id=170179
      role="list"
      data-slot="points"
      className={cn("flex flex-col gap-3 text-base/snug", className)}
      {...props}
    />
  )
}

function Point({
  className,
  icon,
  children,
  ...props
}: React.ComponentProps<"li"> & { icon: React.ReactNode }) {
  return (
    <li
      data-slot="point"
      className={cn(
        "flex gap-3 [&>svg]:size-5.5 [&>svg]:shrink-0 [&>svg]:text-muted-foreground",
        className
      )}
      {...props}
    >
      {icon}
      <div className="min-w-0 wrap-anywhere">{children}</div>
    </li>
  )
}

function PointTitle({ className, ...props }: React.ComponentProps<"strong">) {
  return (
    <strong
      data-slot="point-title"
      className={cn("block font-semibold", className)}
      {...props}
    />
  )
}

/* Names with their values, side by side as far as they fit. */
function Facts({ className, ...props }: React.ComponentProps<"dl">) {
  return (
    <dl
      data-slot="facts"
      className={cn(
        "grid grid-cols-[repeat(auto-fit,minmax(min(--spacing(60),100%),1fr))] gap-x-8 gap-y-5",
        className
      )}
      {...props}
    />
  )
}

function Fact({
  className,
  label,
  children,
  ...props
}: React.ComponentProps<"div"> & { label: string }) {
  return (
    <div data-slot="fact" className={cn("min-w-0", className)} {...props}>
      <dt className="text-sm leading-snug text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 text-base wrap-anywhere whitespace-pre-line">
        {children}
      </dd>
    </div>
  )
}

const noteLook =
  "text-sm wrap-anywhere text-muted-foreground in-data-[slot=dock]:text-inverse-foreground"

/* A quiet line under what it explains. */
function Note({ className, ...props }: React.ComponentProps<"p">) {
  return <p data-slot="note" className={cn(noteLook, className)} {...props} />
}

/* A quiet line that answers a press: a screen reader reads each change, so it stays in the page while it is empty. */
function NoteStatus({ className, ...props }: React.ComponentProps<"output">) {
  return (
    <output
      data-slot="note-status"
      className={cn(noteLook, "block w-full empty:absolute", className)}
      {...props}
    />
  )
}

export { Points, Point, PointTitle, Facts, Fact, Note, NoteStatus }
