import { Link } from "@tanstack/react-router"
import { ButtonLink } from "@workspace/ui/components/button"
import { ButtonGroup } from "@workspace/ui/components/button-group"

import { m } from "@/paraglide/messages"

const examples = [
  m.search_example_1,
  m.search_example_2,
  m.search_example_3,
  m.search_example_4,
  m.search_example_5,
]

export function SearchExamples({
  onPick,
  className,
}: {
  onPick?: () => void
  className?: string
}) {
  return (
    <ButtonGroup className={className} aria-label={m.search_try()}>
      {examples.map((example) => (
        <ButtonLink
          key={example()}
          variant="secondary"
          size="sm"
          render={<Link to="/tim-kiem" search={{ q: example() }} />}
          onClick={onPick}
        >
          {example()}
        </ButtonLink>
      ))}
    </ButtonGroup>
  )
}
