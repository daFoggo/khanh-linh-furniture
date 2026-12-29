import { cva, type VariantProps } from "class-variance-authority"
import * as React from "react"
import { tones, type Tone } from "@workspace/ui/lib/tone"
import { cn } from "@workspace/ui/lib/utils"

const SectionId = React.createContext<string | undefined>(undefined)

/* One part of a page, named by the `SectionTitle` in it. `plain` stands on the page; `tone` is a colored block. */
function Section({
  className,
  surface = "plain",
  tone,
  ...props
}: Omit<React.ComponentProps<"section">, "aria-labelledby"> &
  ({ surface?: "plain"; tone?: undefined } | { surface: "tone"; tone: Tone })) {
  const id = React.useId()
  return (
    <SectionId value={id}>
      <section
        data-slot="section"
        data-surface={surface}
        aria-labelledby={id}
        className={cn(
          "flex min-w-0 flex-col gap-6 outline-none md:gap-8",
          tone && ["rounded-panel bg-tone p-inset corner", tones[tone]],
          className
        )}
        {...props}
      />
    </SectionId>
  )
}

function SectionHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="section-header"
      className={cn(
        "flex flex-wrap items-end justify-between gap-x-6 gap-y-3",
        className
      )}
      {...props}
    />
  )
}

const sectionTitleVariants = cva("min-w-0 text-balance", {
  variants: { size: { title: "text-title", heading: "text-heading" } },
  defaultVariants: { size: "heading" },
})

function SectionTitle({
  className,
  size,
  children,
  ...props
}: Omit<React.ComponentProps<"h2">, "id"> &
  VariantProps<typeof sectionTitleVariants>) {
  return (
    <h2
      id={React.use(SectionId)}
      data-slot="section-title"
      className={cn(sectionTitleVariants({ size }), className)}
      {...props}
    >
      {children}
    </h2>
  )
}

function SectionActions({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="section-actions"
      className={cn("flex flex-wrap items-center gap-2", className)}
      {...props}
    />
  )
}

export { Section, SectionHeader, SectionTitle, SectionActions }
