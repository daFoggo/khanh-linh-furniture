import { IconChevronLeft } from "@tabler/icons-react"
import { Link, useNavigate } from "@tanstack/react-router"
import { money } from "@workspace/db/marks"
import type { Settings } from "@workspace/db/settings"
import { PageHeading } from "@workspace/core/components/page-heading"
import { Button, ButtonLink } from "@workspace/ui/components/button"
import { Note } from "@workspace/ui/components/facts"
import { reportError } from "@workspace/core/errors/report-error"
import { Feature, FeaturePanel } from "@workspace/ui/components/feature"
import { Form } from "@workspace/ui/components/form"
import { Page } from "@workspace/ui/components/page"
import { lazy, Suspense, useRef, useState } from "react"
import type { ComponentType } from "react"

import { AddToCartButton } from "@/components/add-to-cart-button"
import { ProductPrice } from "@/components/product-price"
import { SaveButton } from "@/components/save-button"
import { toneOf } from "@/lib/tone"
import { m } from "@/paraglide/messages"
import type { PageProduct, Terms } from "../queries"
import { percentOf, pick, priceOf, splitPhotos } from "../view"
import type { Choice } from "../view"
import { AskAboutProduct } from "./ask"
import { Choices, choiceOf, hasChoice } from "./choices"
import { Scenes, Stage, useShownColour } from "./photos"
import type { Kind } from "./related"
import { Conditions, Details } from "./terms"

const optional = <P extends object>(load: () => Promise<ComponentType<P>>) =>
  lazy(async () => ({
    default: await load().catch((error): ComponentType<P> => {
      reportError(error)
      return () => null
    }),
  }))
const QuickAsk = optional(() =>
  import("./quick-ask").then((mod) => mod.QuickAsk)
)
const Below = optional(() => import("./below").then((mod) => mod.Below))

export function ProductPage({
  product,
  terms,
  asked,
  kind,
  policy,
  zalo,
  showrooms,
}: {
  product: PageProduct
  terms: Terms
  asked: Choice
  kind: Kind
  policy: Settings["policy"]
  zalo: string
  showrooms: string[]
}) {
  const navigate = useNavigate({ from: "/san-pham/$mon" })
  const [choice, setChoice] = useState(asked)
  const [prevAsked, setPrevAsked] = useState(asked)
  const [navVersion, setNavVersion] = useState(0)
  const sameChoice = (a: Choice, b: Choice) => {
    const left = choiceOf(product, a)
    const right = choiceOf(product, b)
    return left.mau === right.mau && left.co === right.co
  }
  if (!sameChoice(prevAsked, asked)) {
    setPrevAsked(asked)
    if (!sameChoice(choice, asked)) {
      setChoice(asked)
      setNavVersion((version) => version + 1)
    }
  }
  const picked = pick(product, choice)
  const { variant, colour } = picked
  const photosOf = (id: number | undefined) => splitPhotos(product, id).stage
  const [coming] = photosOf(colour?.id)
  const shownColour = useShownColour(colour?.id, coming)
  const percent = percentOf(picked)
  const { oldPrice, price } = variant
  const ask = useRef<HTMLAnchorElement>(null)

  const choose = (next: Choice) => {
    setChoice(next)
    void navigate({
      search: choiceOf(product, next),
      replace: true,
      resetScroll: false,
    })
  }

  return (
    <Page size="full">
      <div className="flex">
        <ButtonLink
          variant="ghost"
          size="sm"
          className="-ml-3"
          render={<Link {...kind.link} />}
        >
          <IconChevronLeft
            data-icon="inline-start"
            aria-hidden="true"
            className="transition-[translate] duration-200 ease-out motion-safe:group-hover/button:-translate-x-1"
          />
          {kind.name}
        </ButtonLink>
      </div>
      <Feature
        tone={toneOf(product.category.tint)}
        surface="split"
        className="lg:min-h-130"
      >
        <div className="relative min-w-0 lg:sticky lg:top-[calc(var(--head)+1rem)] lg:h-full lg:max-h-[calc(100svh-var(--head)-2rem)] lg:min-h-130">
          <Stage
            product={product}
            photos={photosOf(shownColour)}
            colour={shownColour}
            percent={percent}
          />
          <div className="absolute top-4 right-4">
            <SaveButton
              id={product.id}
              name={product.name}
              colourId={colour?.id ?? null}
            />
          </div>
        </div>
        <FeaturePanel>
          <div className="flex flex-col gap-3">
            <PageHeading
              size="title"
              title={product.name}
              lead={product.sentence}
            />
            <div>
              <ProductPrice size="lg" of={priceOf(picked)} />
              {percent !== undefined && oldPrice !== undefined && (
                <Note>
                  {m.product_saved_amount({
                    percent,
                    amount: money(oldPrice - price),
                  })}
                </Note>
              )}
            </div>
          </div>
          {hasChoice(product) && (
            <Form
              className="flex flex-col gap-6"
              onSubmit={(event) => event.preventDefault()}
            >
              <Choices
                key={navVersion}
                product={product}
                picked={picked}
                onChoose={choose}
              />
              <noscript>
                <Button type="submit" variant="secondary">
                  {m.product_choose()}
                </Button>
              </noscript>
            </Form>
          )}
          <Conditions product={product} picked={picked} terms={terms} />
          <div className="flex flex-col gap-3 lg:mt-auto">
            <div className="flex flex-wrap gap-3">
              <AskAboutProduct
                ref={ask}
                size="lg"
                className="grow-2"
                zalo={terms.zalo}
                product={product}
                picked={picked}
              />
              <AddToCartButton
                size="lg"
                className="grow"
                name={product.name}
                disabled={variant.stock === "sold-out"}
                item={{
                  productId: product.id,
                  colourId: colour?.id ?? null,
                  sizeId: picked.size.id,
                }}
              />
            </div>
            {terms.depositPercent > 0 && (
              <Note>
                {m.product_deposit({ percent: terms.depositPercent })}
              </Note>
            )}
          </div>
        </FeaturePanel>
      </Feature>
      <div className="flex flex-col gap-sec max-lg:pt-6 lg:-mt-2">
        <Scenes product={product} colour={shownColour}>
          <Details product={product} terms={terms} />
        </Scenes>
        <Suspense fallback={null}>
          <Below
            product={product}
            kind={kind}
            policy={policy}
            zalo={zalo}
            showrooms={showrooms}
          />
        </Suspense>
      </div>
      <Suspense fallback={null}>
        <QuickAsk
          product={product}
          picked={picked}
          zalo={terms.zalo}
          after={ask}
        />
      </Suspense>
    </Page>
  )
}
