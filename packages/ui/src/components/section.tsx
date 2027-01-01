import { cva, type VariantProps } from "class-variance-authority"
import * as React from "react"
import { mergeProps } from "@base-ui/react/merge-props"
import { useRender } from "@base-ui/react/use-render"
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
  variants: {
    size: {
      title: "text-title",
      heading: "text-heading",
      label: "text-base font-semibold",
    },
  },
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

/* Names to choose from, written large, for a section that shows one of them. Pass its name as `aria-label`. */
function SectionChoices({ className, ...props }: React.ComponentProps<"nav">) {
  return (
    <nav
      data-slot="section-choices"
      className={cn(
        "grid grid-cols-[repeat(auto-fill,minmax(min(8.5rem,100%),1fr))] gap-x-3 xs:gap-x-4 md:grid-cols-1 md:justify-items-start",
        className
      )}
      {...props}
    />
  )
}

/* `aria-current` marks the one that shows: a clover pushes its name aside. */
function SectionChoice({
  className,
  render,
  ...props
}: useRender.ComponentProps<"a">) {
  return useRender({
    defaultTagName: "a",
    props: mergeProps<"a">(
      {
        className: cn(
          "relative flex min-h-11 items-center py-1 text-title text-muted-foreground transition-[color,padding] duration-300 ease-bouncy before:absolute before:left-0 before:size-[0.8em] before:scale-0 before:-rotate-90 before:bg-primary before:transition-[scale,rotate] before:duration-300 before:ease-springy before:shape-cookie4 hover:text-foreground nth-[2]:before:shape-sunny nth-[3]:before:shape-clover nth-[4]:before:shape-gem max-xs:text-xl chosen:pl-[1.08em] chosen:text-foreground chosen:before:scale-100 chosen:before:rotate-0 forced-colors:chosen:before:bg-[Highlight]",
          className
        ),
      },
      props
    ),
    render,
    state: { slot: "section-choice" },
  })
}

export {
  Section,
  SectionHeader,
  SectionTitle,
  SectionActions,
  SectionChoices,
  SectionChoice,
}
