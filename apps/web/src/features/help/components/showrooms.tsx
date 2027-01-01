import { IconArrowUpRight } from "@tabler/icons-react"
import { Link } from "@tanstack/react-router"
import { ButtonLink } from "@workspace/ui/components/button"
import {
  Feature,
  FeatureCaption,
  FeatureFigure,
  FeatureText,
  FeatureTitle,
} from "@workspace/ui/components/feature"
import { Photo } from "@workspace/ui/components/photo"
import { Section, SectionTitle } from "@workspace/ui/components/section"
import { Shape } from "@workspace/ui/components/shape"
import { Status } from "@workspace/ui/components/status"

import { directions } from "@/lib/addresses"
import { m } from "@/paraglide/messages"
import photo from "../img/showroom-640.webp"
import photoMiddle from "../img/showroom-800.webp"
import photoLarge from "../img/showroom-1200.webp"
import type { Help } from "../queries"

type Hours = Pick<Help, "opening" | "policy">

function Opening({ opening, policy }: Hours) {
  if (opening === "holiday")
    return <Status variant="off">{m.help_holiday()}</Status>
  return (
    <div className="flex flex-wrap items-center gap-x-3">
      <Status variant={opening === "open" ? "on" : "off"}>
        {opening === "open" ? m.help_open() : m.help_closed()}
      </Status>
      <FeatureText>
        {m.help_hours({ from: policy.opensAt, to: policy.closesAt })}
      </FeatureText>
    </div>
  )
}

function badgeText({ opening, policy: { opensAt, closesAt } }: Hours) {
  if (opening === "holiday")
    return [m.help_badge_holiday(), m.help_badge_holiday_text()]
  return opening === "open"
    ? [m.help_badge_open(), m.help_badge_closes({ time: closesAt })]
    : [m.help_badge_closed(), m.help_badge_opens({ time: opensAt })]
}

function InShowroom(hours: Hours) {
  return (
    <div className="relative mx-auto aspect-square w-full max-w-160">
      <Shape variant="clip" shape="cookie4">
        <Photo
          src={photo}
          srcSet={`${photo} 640w, ${photoMiddle} 800w, ${photoLarge} 1200w`}
          sizes="(width < 42rem) calc(100vw - 2rem), (width < 64rem) 40rem, 45vw"
          width={1200}
          height={1200}
          alt={m.help_photo_showroom()}
        />
      </Shape>
      <FeatureFigure
        shape="sunny"
        variant="stamp"
        aria-hidden="true"
        className="absolute bottom-[4%] left-0 size-32 lg:-left-6 lg:size-44"
      >
        {badgeText(hours).join("\n")}
      </FeatureFigure>
    </div>
  )
}

export function Showrooms({
  showrooms,
  ...hours
}: Pick<Help, "showrooms"> & Hours) {
  if (showrooms.length === 0) return null
  return (
    <Section
      id="showroom"
      className="lg:grid lg:grid-cols-2 lg:items-center lg:gap-x-16"
    >
      <div className="flex min-w-0 flex-col gap-6 md:gap-8">
        <div className="flex flex-col gap-3">
          <SectionTitle>{m.help_showrooms()}</SectionTitle>
          <FeatureText>{m.help_showrooms_text()}</FeatureText>
        </div>
        <div className="flex flex-col gap-gap">
          {showrooms.map(({ id, name, address }, index) => (
            <Feature
              key={id}
              tone={index % 2 === 0 ? "sky" : "blush"}
              className="sm:flex-row sm:items-center"
            >
              <FeatureCaption className="flex-1">
                <FeatureTitle size="title">{name}</FeatureTitle>
                <FeatureText tone="default">{address}</FeatureText>
                <Opening {...hours} />
              </FeatureCaption>
              <div className="px-inset-sm max-sm:pb-inset-sm">
                <ButtonLink
                  variant="white"
                  aria-label={m.help_directions_to({ name })}
                  render={<Link {...directions(`${address}, ${name}`)} />}
                >
                  <IconArrowUpRight
                    data-icon="inline-start"
                    aria-hidden="true"
                  />
                  {m.help_directions()}
                </ButtonLink>
              </div>
            </Feature>
          ))}
        </div>
      </div>
      <InShowroom {...hours} />
    </Section>
  )
}
