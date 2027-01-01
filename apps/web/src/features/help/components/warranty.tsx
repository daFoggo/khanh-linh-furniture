import {
  FeatureCaption,
  FeatureNumber,
  FeatureText,
} from "@workspace/ui/components/feature"
import { Photo, PhotoFigure } from "@workspace/ui/components/photo"
import { Section, SectionTitle } from "@workspace/ui/components/section"

import { m } from "@/paraglide/messages"
import fabric from "../img/vai-640.webp"
import lamp from "../img/den-640.webp"
import wood from "../img/go-640.webp"
import woodMiddle from "../img/go-800.webp"
import woodLarge from "../img/go-1200.webp"
import type { Help } from "../queries"

export const hasWarranty = ({ policy }: Pick<Help, "policy">) =>
  policy.frameWarrantyMonths > 0 || policy.otherWarrantyMonths > 0

const small = "(width < 48rem) 50vw, 25vw"

export function Warranty({ policy }: Pick<Help, "policy">) {
  if (!hasWarranty({ policy })) return null
  const parts = [
    {
      months: policy.frameWarrantyMonths,
      of: m.help_warranty_frame(),
      photo: {
        src: wood,
        srcSet: `${wood} 640w, ${woodMiddle} 800w, ${woodLarge} 1200w`,
        sizes: "(width < 48rem) calc(100vw - 2rem), 50vw",
        width: 1200,
        height: 1200,
        alt: m.help_photo_wood(),
      },
    },
    {
      months: policy.otherWarrantyMonths,
      of: m.help_warranty_fabric(),
      photo: {
        src: fabric,
        sizes: small,
        width: 640,
        height: 525,
        alt: m.help_photo_fabric(),
      },
    },
    {
      months: policy.otherWarrantyMonths,
      of: m.help_warranty_lamp(),
      photo: {
        src: lamp,
        sizes: small,
        width: 640,
        height: 640,
        alt: m.help_photo_lamp(),
      },
    },
  ].filter(({ months }) => months > 0)
  return (
    <Section id="bao-hanh">
      <SectionTitle>{m.help_warranty()}</SectionTitle>
      <div className="grid grid-cols-2 gap-x-gap gap-y-6 md:auto-cols-fr md:grid-flow-col md:grid-cols-none">
        {parts.map(({ months, of, photo }) => (
          <div
            key={of}
            className="flex min-w-0 flex-col gap-4 first:nth-last-[odd]:col-span-2"
          >
            <PhotoFigure className="h-48 sm:h-72 xl:h-96">
              <Photo {...photo} />
            </PhotoFigure>
            <FeatureCaption>
              <FeatureNumber size="title">
                {m.help_months({ months })}
              </FeatureNumber>
              <FeatureText tone="default">{of}</FeatureText>
            </FeatureCaption>
          </div>
        ))}
      </div>
      <FeatureText>{m.help_warranty_text()}</FeatureText>
    </Section>
  )
}
