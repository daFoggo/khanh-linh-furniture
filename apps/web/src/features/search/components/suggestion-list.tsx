import { useQuery } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"
import { ButtonLink } from "@workspace/ui/components/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { FailureAlert } from "@workspace/ui/components/failure-alert"
import {
  ItemContent,
  ItemLink,
  ItemLinks,
  ItemMedia,
  ItemTitle,
} from "@workspace/ui/components/item"
import { SkeletonText } from "@workspace/ui/components/skeleton"
import { SpokenStatus } from "@workspace/ui/components/visually-hidden"

import { ProductPhoto } from "@/components/product-photo"
import { ProductPrice } from "@/components/product-price"
import { SearchExamples } from "@/components/search-examples"
import { product as productPage } from "@/lib/addresses"
import { m } from "@/paraglide/messages"
import type { Suggestions } from "../queries"
import { suggestionsQuery } from "../queries"

function Suggestion({
  product,
  isSelected,
  onSelect,
  onPick,
}: {
  product: Suggestions["items"][number]
  isSelected: boolean
  onSelect: () => void
  onPick: () => void
}) {
  return (
    <ItemLink
      data-command-suggestion=""
      data-selected={isSelected ? "true" : undefined}
      render={<Link {...productPage(product.slug, product.photo?.colourId)} />}
      onPointerMove={onSelect}
      onClick={onPick}
    >
      <ItemMedia variant="photo">
        <ProductPhoto
          photo={product.photo && { ...product.photo, alt: "" }}
          tileScale={80}
          sizes="4rem"
        />
      </ItemMedia>
      <ItemContent>
        <ItemTitle>{product.name}</ItemTitle>
        <ProductPrice of={product} size="sm" />
      </ItemContent>
    </ItemLink>
  )
}

export function SuggestionList({
  words,
  activeIndex = -1,
  onActiveChange,
  onPick,
}: {
  words: string
  activeIndex?: number
  onActiveChange?: (index: number) => void
  onPick: () => void
}) {
  const { data, isError } = useQuery(suggestionsQuery(words))
  if (words === "") return <SearchExamples onPick={onPick} />
  if (isError) return <FailureAlert>{m.search_failed()}</FailureAlert>
  if (!data) return <SkeletonText label={m.search_loading()} />
  const { items, total } = data
  const activeLabel =
    activeIndex >= 0 && activeIndex < items.length
      ? items[activeIndex]?.name
      : activeIndex === items.length && total > items.length
        ? m.search_all({ count: total })
        : undefined
  return (
    <div className="flex flex-col">
      <SpokenStatus>
        {activeLabel ?? m.products_count({ count: total })}
      </SpokenStatus>
      {items.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyTitle>{m.search_none()}</EmptyTitle>
            <EmptyDescription>{m.search_none_text()}</EmptyDescription>
          </EmptyHeader>
          <SearchExamples className="justify-center" onPick={onPick} />
        </Empty>
      ) : (
        <ItemLinks>
          {items.map((product, index) => (
            <Suggestion
              key={product.id}
              product={product}
              isSelected={index === activeIndex}
              onSelect={() => onActiveChange?.(index)}
              onPick={onPick}
            />
          ))}
        </ItemLinks>
      )}
      {total > items.length && (
        <ButtonLink
          variant="secondary"
          data-command-suggestion=""
          data-selected={activeIndex === items.length ? "true" : undefined}
          className="mt-3"
          render={<Link to="/tim-kiem" search={{ q: words }} />}
          onPointerMove={() => onActiveChange?.(items.length)}
          onClick={onPick}
        >
          {m.search_all({ count: total })}
        </ButtonLink>
      )}
    </div>
  )
}
