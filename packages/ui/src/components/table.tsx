import * as React from "react"
import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cn } from "@workspace/ui/lib/utils"

function Table({ className, ...props }: React.ComponentProps<"table">) {
  return (
    <div
      data-slot="table-container"
      role={props["aria-label"] === undefined ? undefined : "group"}
      aria-label={props["aria-label"]}
      className="relative -mx-3 scroll-fade-x overflow-x-auto rounded-xl focus-visible:-outline-offset-2 in-data-[slot=card-content]:-my-3"
    >
      <table
        data-slot="table"
        className={cn(
          "w-full caption-bottom text-sm tabular-nums transition-opacity aria-busy:opacity-60",
          className
        )}
        {...props}
      />
    </div>
  )
}

function TableHeader({ className, ...props }: React.ComponentProps<"thead">) {
  return (
    <thead
      data-slot="table-header"
      className={cn("[&_th]:text-muted-foreground", className)}
      {...props}
    />
  )
}

function TableBody({ className, ...props }: React.ComponentProps<"tbody">) {
  return <tbody data-slot="table-body" className={className} {...props} />
}

function TableFooter({ className, ...props }: React.ComponentProps<"tfoot">) {
  return (
    <tfoot
      data-slot="table-footer"
      className={cn("font-medium", className)}
      {...props}
    />
  )
}

function TableRow({ className, ...props }: React.ComponentProps<"tr">) {
  return (
    <tr
      data-slot="table-row"
      className={cn(
        "relative isolate before:absolute before:inset-0 before:-z-1 before:rounded-xl before:transition-colors has-focus-visible:before:bg-field has-aria-expanded:before:bg-field has-[[data-slot=table-row-button]:enabled]:hover:before:bg-field data-[state=selected]:before:bg-field",
        className
      )}
      {...props}
    />
  )
}

function TableHead({
  className,
  wrap = false,
  ...props
}: React.ComponentProps<"th"> & { wrap?: boolean }) {
  return (
    <th
      data-slot="table-head"
      data-wrap={wrap || undefined}
      className={cn(
        "h-10 px-3 text-left align-middle font-medium whitespace-nowrap text-foreground data-wrap:min-w-24 data-wrap:py-3 data-wrap:wrap-anywhere data-wrap:whitespace-normal [&:has([role=checkbox])]:pr-0",
        className
      )}
      {...props}
    />
  )
}

function TableCell({
  className,
  wrap = false,
  ...props
}: React.ComponentProps<"td"> & { wrap?: boolean }) {
  return (
    <td
      data-slot="table-cell"
      data-wrap={wrap || undefined}
      className={cn(
        "p-3 align-middle whitespace-nowrap data-wrap:min-w-24 data-wrap:wrap-anywhere data-wrap:whitespace-normal [&:has([role=checkbox])]:pr-0",
        className
      )}
      {...props}
    />
  )
}

/* The name of a row as a button that covers the whole row. Another button in the row stands above it when it is `relative`, as Button is. */
function TableRowButton({ className, ...props }: ButtonPrimitive.Props) {
  return (
    <ButtonPrimitive
      data-slot="table-row-button"
      className={cn(
        "max-w-full text-left outline-none after:absolute after:inset-0 after:rounded-xl focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-ring",
        className
      )}
      {...props}
    />
  )
}

function TableNote({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="table-note"
      className={cn("font-normal text-muted-foreground", className)}
      {...props}
    />
  )
}

function TableCaption({
  className,
  ...props
}: React.ComponentProps<"caption">) {
  return (
    <caption
      data-slot="table-caption"
      className={cn("mt-4 text-sm text-muted-foreground", className)}
      {...props}
    />
  )
}

export {
  Table,
  TableHeader,
  TableBody,
  TableFooter,
  TableHead,
  TableRow,
  TableRowButton,
  TableCell,
  TableNote,
  TableCaption,
}
