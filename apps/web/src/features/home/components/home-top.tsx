import { Link } from "@tanstack/react-router"
import { PageHeading } from "@workspace/core/components/page-heading"
import type { ShopCard } from "@workspace/db/shop"
import {
  Feature,
  FeatureCaption,
  FeatureLink,
  FeatureMedia,
  FeatureRow,
  FeatureTitle,
} from "@workspace/ui/components/feature"
import type { Tone } from "@workspace/ui/lib/tone"

import { ProductPhoto } from "@/components/product-photo"
import { ProductPrice } from "@/components/product-price"
import { product } from "@/lib/addresses"
import { m } from "@/paraglide/messages"
import type { Home } from "../queries"

const heroTones: Tone[] = ["sky", "blush", "butter"]
const tallerThanSquare = 1.4
const widest = 94

function NameAndPrice({ of }: { of: ShopCard }) {
  return (
    <FeatureCaption>
      <FeatureTitle level={2}>
        <FeatureLink
          render={<Link {...product(of.slug, of.photo?.colourId)} />}
        >
          {of.name}
        </FeatureLink>
      </FeatureTitle>
      <ProductPrice of={of} />
    </FeatureCaption>
  )
}

export function HomeTop({
  home: { lead, heroes },
}: {
  home: Pick<Home, "lead" | "heroes">
}) {
  const heading = <PageHeading title={m.home_heading()} size="display" />
  if (!lead && heroes.length === 0) return heading
  return (
    <div className="grid grid-cols-1 gap-gap lg:min-h-152 lg:grid-flow-col lg:grid-cols-[41fr_59fr] lg:grid-rows-[auto_1fr]">
      <div
        className={
          lead
            ? "pb-1 motion-safe:animate-[hero-settle_300ms_var(--ease-out)_backwards] lg:col-start-2 lg:pb-4"
            : "pb-1 motion-safe:animate-[hero-settle_300ms_var(--ease-out)_backwards] lg:col-span-2 lg:pb-4"
        }
      >
        {heading}
      </div>
      {lead && (
        <Feature
          entrance="settle"
          className="h-88 sm:h-120 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:h-auto"
        >
          <FeatureMedia>
            <ProductPhoto
              photo={lead.scene ?? lead.photo}
              sizes="(min-width: 64rem) 40vw, 100vw"
              loading="eager"
              fetchPriority="high"
              variant="plain"
            />
          </FeatureMedia>
          <NameAndPrice of={lead} />
        </Feature>
      )}
      {heroes.length > 0 && (
        <FeatureRow className={lead ? "lg:col-start-2" : "lg:col-span-2"}>
          {heroes.map((hero, index) => (
            <Feature
              key={hero.id}
              tone={heroTones[index]}
              entrance="rise"
              style={{ animationDelay: `${(index + 1) * 75}ms` }}
              className="h-72 max-sm:min-w-38 sm:h-88 lg:h-auto"
            >
              <FeatureMedia>
                <ProductPhoto
                  photo={hero.photo}
                  tileScale={Math.min(
                    hero.tileScale * tallerThanSquare,
                    widest
                  )}
                  sizes="(min-width: 64rem) 20vw, 50vw"
                  loading="eager"
                />
              </FeatureMedia>
              <NameAndPrice of={hero} />
            </Feature>
          ))}
        </FeatureRow>
      )}
    </div>
  )
}
