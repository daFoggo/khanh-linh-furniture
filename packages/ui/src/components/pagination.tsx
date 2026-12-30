import * as React from "react"
import { cn } from "@workspace/ui/lib/utils"

import { ButtonLink } from "@workspace/ui/components/button"
import {
  IconChevronLeft,
  IconChevronRight,
  IconDots,
} from "@tabler/icons-react"

/* Pass its name as `aria-label`. */
function Pagination({ className, ...props }: React.ComponentProps<"nav">) {
  return (
    <nav
      data-slot="pagination"
      className={cn("mx-auto flex w-full justify-center", className)}
      {...props}
    />
  )
}

function PaginationContent({
  className,
  ...props
}: React.ComponentProps<"ul">) {
  return (
    <ul
      data-slot="pagination-content"
      className={cn("flex flex-wrap items-center gap-1", className)}
      {...props}
    />
  )
}

function PaginationItem({ ...props }: React.ComponentProps<"li">) {
  return <li data-slot="pagination-item" {...props} />
}

type PaginationLinkProps = {
  isActive?: boolean
} & Omit<React.ComponentProps<typeof ButtonLink>, "variant">

function PaginationLink({
  className,
  isActive,
  size = "icon",
  ...props
}: PaginationLinkProps) {
  return (
    <ButtonLink
      variant={isActive ? "secondary" : "ghost"}
      size={size}
      aria-current={isActive ? "page" : undefined}
      data-slot="pagination-link"
      data-active={isActive}
      className={cn("font-normal chosen:font-bold", className)}
      {...props}
    />
  )
}

/* Pass its name as `aria-label`. */
function PaginationPrevious(props: React.ComponentProps<typeof ButtonLink>) {
  return (
    <ButtonLink variant="ghost" size="icon" {...props}>
      <IconChevronLeft aria-hidden="true" />
    </ButtonLink>
  )
}

function PaginationNext(props: React.ComponentProps<typeof ButtonLink>) {
  return (
    <ButtonLink variant="ghost" size="icon" {...props}>
      <IconChevronRight aria-hidden="true" />
    </ButtonLink>
  )
}

function PaginationEllipsis({
  className,
  ...props
}: React.ComponentProps<"span">) {
  return (
    <span
      aria-hidden="true"
      data-slot="pagination-ellipsis"
      className={cn("flex size-8 items-center justify-center", className)}
      {...props}
    >
      <IconDots className="size-4" />
    </span>
  )
}

export {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
}
