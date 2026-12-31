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
  onPick,
}: {
  product: Suggestions["items"][number]
  onPick: () => void
}) {
  return (
    <ItemLink
      render={<Link {...productPage(product.slug, product.photo?.colourId)} />}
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
  onPick,
}: {
  words: string
  onPick: () => void
}) {
  const { data, isError } = useQuery(suggestionsQuery(words))
  if (words === "") return <SearchExamples onPick={onPick} />
  if (isError) return <FailureAlert>{m.search_failed()}</FailureAlert>
  if (!data) return <SkeletonText label={m.search_loading()} />
  const { items, total } = data
  return (
    <>
      <SpokenStatus>{m.products_count({ count: total })}</SpokenStatus>
      {items.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyTitle>{m.search_none()}</EmptyTitle>
            <EmptyDescription>{m.search_none_text()}</EmptyDescription>
          </EmptyHeader>
          <SearchExamples onPick={onPick} />
        </Empty>
      ) : (
        <ItemLinks>
          {items.map((product) => (
            <Suggestion key={product.id} product={product} onPick={onPick} />
          ))}
        </ItemLinks>
      )}
      {total > items.length && (
        <ButtonLink
          variant="secondary"
          render={<Link to="/tim-kiem" search={{ q: words }} />}
          onClick={onPick}
        >
          {m.search_all({ count: total })}
        </ButtonLink>
      )}
    </>
  )
}
