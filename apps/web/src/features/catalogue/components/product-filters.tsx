import { Link } from "@tanstack/react-router"
import { ButtonLink } from "@workspace/ui/components/button"
import { ButtonGroup } from "@workspace/ui/components/button-group"
import { Swatch } from "@workspace/ui/components/swatch"
import { VisuallyHidden } from "@workspace/ui/components/visually-hidden"
import type { ComponentProps, ReactNode } from "react"

import { m } from "@/paraglide/messages"
import type { Choice, choicesOf } from "../filters"
import { hueColours, hueNames, priceName } from "../labels"
import type { ListSearch } from "../address"

export type Choices = ReturnType<typeof choicesOf>
type Change = Partial<Pick<ListSearch, "mau" | "gia">>

export function FilterLink({
  change,
  isLocked = false,
  ...props
}: { change: Change; isLocked?: boolean; children?: ReactNode } & Omit<
  ComponentProps<typeof ButtonLink>,
  "render" | "href"
>) {
  return (
    <ButtonLink
      render={
        <Link
          to="."
          search={(search) => ({ ...search, ...change, trang: undefined })}
          activeOptions={{ exact: true }}
          disabled={isLocked}
          resetScroll={false}
          replace
        />
      }
      {...props}
    />
  )
}

const pressed = ({ isChosen }: Choice) => (isChosen ? "true" : undefined)

export function HueDots({ choices }: { choices: Choices["hues"] }) {
  if (choices.length === 0) return null
  return (
    <ButtonGroup className="gap-0" aria-label={m.filter_colour()}>
      {choices.map((choice) => (
        <FilterLink
          key={choice.value}
          variant="ghost"
          size="icon-sm"
          aria-current={pressed(choice)}
          change={{ mau: choice.isChosen ? undefined : choice.value }}
          isLocked={choice.isLocked}
        >
          <Swatch color={hueColours[choice.value]} />
          <VisuallyHidden>{hueNames[choice.value]()}</VisuallyHidden>
        </FilterLink>
      ))}
    </ButtonGroup>
  )
}

export function HueChips({ choices }: { choices: Choices["hues"] }) {
  return (
    <ButtonGroup aria-label={m.filter_colour()}>
      {choices.map((choice) => (
        <FilterLink
          key={choice.value}
          variant="secondary"
          size="sm"
          aria-current={pressed(choice)}
          change={{ mau: choice.isChosen ? undefined : choice.value }}
          isLocked={choice.isLocked}
        >
          {!choice.isChosen && <Swatch color={hueColours[choice.value]} />}
          {hueNames[choice.value]()}
        </FilterLink>
      ))}
    </ButtonGroup>
  )
}

export function PriceChips({ choices }: { choices: Choices["prices"] }) {
  if (choices.length === 0) return null
  return (
    <ButtonGroup aria-label={m.filter_price()}>
      {choices.map((choice) => (
        <FilterLink
          key={choice.value}
          variant="secondary"
          size="sm"
          className="min-w-40"
          aria-current={pressed(choice)}
          change={{ gia: choice.isChosen ? undefined : choice.value }}
          isLocked={choice.isLocked}
        >
          {priceName(choice.value)}
        </FilterLink>
      ))}
    </ButtonGroup>
  )
}

export function ClearFilters(
  props: Omit<ComponentProps<typeof FilterLink>, "change">
) {
  return (
    <FilterLink change={{ mau: undefined, gia: undefined }} {...props}>
      {m.filter_clear()}
    </FilterLink>
  )
}
