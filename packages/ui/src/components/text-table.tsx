import type { ReactNode } from "react"
import { cn } from "@workspace/ui/lib/utils"

const tile =
  "relative isolate min-w-24 bg-background px-4 py-3 text-left wrap-break-word before:absolute before:inset-0 before:-z-1 first:left-0 first:z-1 first:before:rounded-l-xl last:before:rounded-r-xl max-md:max-w-60 max-md:px-3 max-md:first:sticky max-md:first:max-w-36"
const columnsOnPhone = 3

/* A table inside a text: each row is a filled tile, and on a phone a wide one scrolls in its own frame while the first column stays. */
export function TextTable({
  label,
  head,
  rows,
}: {
  label: string
  head: ReactNode[]
  rows: ReactNode[][]
}) {
  return (
    <div
      data-slot="text-table"
      role="group"
      aria-label={label}
      tabIndex={0}
      className="relative scroll-fade-r overflow-x-auto overflow-y-hidden overscroll-x-contain rounded-xl focus-visible:mask-none focus-visible:outline-offset-2"
    >
      <table
        aria-label={label}
        className={cn(
          "-my-1 w-full border-separate border-spacing-x-0 border-spacing-y-1 text-base/normal tabular-nums lg:text-lg/normal",
          head.length > columnsOnPhone && "max-md:w-max max-md:min-w-full"
        )}
      >
        <thead>
          <tr>
            {head.map((text, column) => (
              <th
                key={column}
                scope="col"
                className={cn(
                  tile,
                  "align-bottom font-semibold before:bg-tone-2"
                )}
              >
                {text}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((cells, row) => (
            <tr key={row}>
              {cells.map((text, column) => (
                <td
                  key={column}
                  className={cn(
                    tile,
                    "align-top before:bg-tone first:font-medium"
                  )}
                >
                  {text}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
