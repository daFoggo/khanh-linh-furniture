import {
  IconArrowsExchange,
  IconMapPin,
  IconMessageCircle,
} from "@tabler/icons-react"
import { Link } from "@tanstack/react-router"
import { PageHeading } from "@workspace/core/components/page-heading"
import { days, money } from "@workspace/db/marks"
import { ButtonLink } from "@workspace/ui/components/button"
import {
  Disclosure,
  DisclosureContent,
  DisclosureTitle,
} from "@workspace/ui/components/disclosure"
import {
  Feature,
  FeatureAmount,
  FeatureCaption,
  FeatureFigure,
  FeatureMedia,
  FeatureNumber,
  FeatureText,
  FeatureTitle,
  FeatureUnit,
} from "@workspace/ui/components/feature"
import { Page } from "@workspace/ui/components/page"
import { EmailText, PlainText } from "@workspace/ui/components/plain-text"
import { Section, SectionTitle } from "@workspace/ui/components/section"
import {
  ShapeNav,
  ShapeNavFigure,
  ShapeNavLabel,
  ShapeNavLink,
} from "@workspace/ui/components/shape-nav"
import type { ReactNode } from "react"

import { ZaloIcon } from "@/components/zalo-icon"
import { ProductPhoto } from "@/components/product-photo"
import { help as part, mail, phone, readablePhone, zalo } from "@/lib/addresses"
import { m } from "@/paraglide/messages"
import type { Help } from "../queries"
import { Showrooms } from "./showrooms"
import { hasWarranty, Warranty } from "./warranty"

const besideItsText = ""

const shortDays = ([from, to]: [number, number]) =>
  from === to ? String(from) : `${from}–${to}`

function Parts({ help }: { help: Help }) {
  const { policy } = help
  return (
    <ShapeNav aria-label={m.help_parts()}>
      <ShapeNavLink tone="sky" render={<Link {...part("giao-hang")} />}>
        <ShapeNavFigure shape="cookie4" active="cookie6">
          <FeatureAmount unit={m.help_day_unit()}>
            {shortDays(policy.cityDays)}
          </FeatureAmount>
        </ShapeNavFigure>
        <ShapeNavLabel>{m.help_delivery_short()}</ShapeNavLabel>
      </ShapeNavLink>
      {hasWarranty(help) && (
        <ShapeNavLink tone="leaf" render={<Link {...part("bao-hanh")} />}>
          <ShapeNavFigure shape="gem" active="clover">
            <FeatureAmount unit={m.help_month_unit()}>
              {policy.frameWarrantyMonths || policy.otherWarrantyMonths}
            </FeatureAmount>
          </ShapeNavFigure>
          <ShapeNavLabel>{m.footer_warranty()}</ShapeNavLabel>
        </ShapeNavLink>
      )}
      <ShapeNavLink tone="butter" render={<Link {...part("doi-tra")} />}>
        <ShapeNavFigure shape="sunny" active="flower">
          {policy.returnDays > 0 ? (
            <FeatureAmount unit={m.help_day_unit()}>
              {policy.returnDays}
            </FeatureAmount>
          ) : (
            <IconArrowsExchange aria-hidden="true" />
          )}
        </ShapeNavFigure>
        <ShapeNavLabel>{m.footer_returns()}</ShapeNavLabel>
      </ShapeNavLink>
      {help.faqs.length > 0 && (
        <ShapeNavLink tone="blush" render={<Link {...part("hoi-dap")} />}>
          <ShapeNavFigure shape="clover" active="cookie4">
            <IconMessageCircle aria-hidden="true" />
          </ShapeNavFigure>
          <ShapeNavLabel>{m.help_questions()}</ShapeNavLabel>
        </ShapeNavLink>
      )}
      {help.showrooms.length > 0 && (
        <ShapeNavLink tone="sky" render={<Link {...part("showroom")} />}>
          <ShapeNavFigure shape="pentagon" active="sunny">
            <IconMapPin aria-hidden="true" />
          </ShapeNavFigure>
          <ShapeNavLabel>{m.footer_showrooms()}</ShapeNavLabel>
        </ShapeNavLink>
      )}
    </ShapeNav>
  )
}

function Fact({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Feature surface="plain">
      <FeatureCaption>
        <FeatureTitle>{title}</FeatureTitle>
        <FeatureText>{children}</FeatureText>
      </FeatureCaption>
    </Feature>
  )
}

function Delivery({ policy, arrives, daysOff, delivered }: Help) {
  const { freeShippingFrom, shippingFee } = policy
  return (
    <Section id="giao-hang">
      <SectionTitle>{m.help_delivery()}</SectionTitle>
      <div className="grid grid-cols-1 gap-gap lg:grid-cols-[2fr_1fr]">
        <Feature tone="sky" className="md:min-h-96 md:flex-row xl:min-h-108">
          <FeatureCaption className="flex-1 md:max-xl:basis-0">
            <FeatureTitle>{m.help_city()}</FeatureTitle>
            <FeatureNumber size="display">
              {days(policy.cityDays)}
              <FeatureUnit>{m.help_workdays_unit()}</FeatureUnit>
            </FeatureNumber>
            <div className="pt-3">
              <FeatureText tone="default">
                {arrives.from === arrives.to
                  ? m.help_arrives_on({ day: arrives.from })
                  : m.help_arrives(arrives)}
              </FeatureText>
            </div>
            <div className="mt-auto pt-6">
              <FeatureText tone="default">
                {freeShippingFrom === 0 || shippingFee === 0
                  ? m.help_free()
                  : m.help_free_from({
                      amount: money(freeShippingFrom),
                      fee: money(shippingFee),
                    })}
              </FeatureText>
            </div>
          </FeatureCaption>
          {delivered && (
            <FeatureMedia className="mb-inset-sm h-56 flex-none md:h-auto md:w-[56%]">
              <ProductPhoto
                photo={{ ...delivered, alt: besideItsText }}
                sizes="(width < 48rem) 84vw, 32vw"
              />
            </FeatureMedia>
          )}
        </Feature>
        <Feature>
          <FeatureCaption className="flex-1">
            <FeatureTitle>{m.help_far()}</FeatureTitle>
            <FeatureNumber>
              {days(policy.farDays)}
              <FeatureUnit>{m.help_workdays_unit()}</FeatureUnit>
            </FeatureNumber>
            <div className="mt-auto pt-6">
              <FeatureText tone="default">{m.help_far_fee()}</FeatureText>
            </div>
          </FeatureCaption>
        </Feature>
      </div>
      <div className="grid grid-cols-1 gap-x-gap gap-y-6 md:grid-cols-3">
        <Fact title={m.help_fitted()}>{m.help_fitted_text()}</Fact>
        <Fact title={m.help_when()}>
          {m.help_when_text({ hour: policy.cutoffHour })}
        </Fact>
        <Fact title={m.help_days_off()}>
          {[m.help_sunday(), ...daysOff].join(", ")}
        </Fact>
      </div>
    </Section>
  )
}

function Returns({ policy: { returnDays } }: Pick<Help, "policy">) {
  return (
    <Section
      id="doi-tra"
      surface="tone"
      tone="butter"
      className="lg:grid lg:grid-cols-2 lg:gap-x-12"
    >
      <div className="flex flex-col justify-between gap-8">
        {returnDays > 0 && (
          <FeatureFigure
            shape="flower"
            variant="strong"
            aria-hidden="true"
            className="size-32 md:size-40"
          >
            <FeatureAmount size="display" unit={m.help_day_unit()}>
              {returnDays}
            </FeatureAmount>
          </FeatureFigure>
        )}
        <SectionTitle>
          {returnDays > 0
            ? m.help_returns({ days: returnDays })
            : m.help_returns_at_once()}
        </SectionTitle>
      </div>
      <div className="flex flex-col justify-center gap-6 md:gap-8">
        <Fact title={m.help_faulty()}>{m.help_faulty_text()}</Fact>
        <Fact title={m.help_cancel()}>{m.help_cancel_text()}</Fact>
        <Fact title={m.help_regret()}>{m.help_regret_text()}</Fact>
      </div>
    </Section>
  )
}

function Questions({ faqs, seller }: Pick<Help, "faqs" | "seller">) {
  if (faqs.length === 0) return null
  return (
    <Section
      id="hoi-dap"
      className="lg:grid lg:grid-cols-[1fr_2fr] lg:items-start lg:gap-x-12"
    >
      <div className="flex flex-col items-start gap-4">
        <SectionTitle>{m.help_questions()}</SectionTitle>
        <FeatureText>{m.help_questions_text()}</FeatureText>
        <ButtonLink
          variant="secondary"
          render={<Link {...phone(seller.phone)} />}
        >
          {m.help_call({ phone: readablePhone(seller.phone) })}
        </ButtonLink>
      </div>
      <div className="flex min-w-0 flex-col">
        {faqs.map(({ id, question, answer }, index) => (
          <Disclosure key={id} name="hoi-dap" open={index === 0}>
            <DisclosureTitle>{question}</DisclosureTitle>
            <DisclosureContent>{answer}</DisclosureContent>
          </Disclosure>
        ))}
      </div>
    </Section>
  )
}

function Legal({ seller, legal }: Pick<Help, "seller" | "legal">) {
  return (
    <div className="grid grid-cols-1 gap-x-12 gap-y-sec lg:grid-cols-3">
      <Section id="nguoi-ban">
        <SectionTitle size="title">{m.footer_seller()}</SectionTitle>
        <div className="flex flex-col items-start">
          <PlainText size="lg">{seller.name}</PlainText>
          {seller.address && <PlainText size="lg">{seller.address}</PlainText>}
          {seller.taxCode && (
            <PlainText size="lg">
              {m.footer_tax_code({ code: seller.taxCode })}
            </PlainText>
          )}
          <ButtonLink variant="link" render={<Link {...phone(seller.phone)} />}>
            {readablePhone(seller.phone)}
          </ButtonLink>
          <ButtonLink variant="link" render={<Link {...mail(seller.email)} />}>
            <EmailText>{seller.email}</EmailText>
          </ButtonLink>
        </div>
      </Section>
      <Section id="quyen-rieng-tu">
        <SectionTitle size="title">{m.footer_privacy()}</SectionTitle>
        <PlainText size="lg">{legal.privacy}</PlainText>
        <PlainText size="lg">{m.help_privacy_visits()}</PlainText>
      </Section>
      <Section id="khieu-nai">
        <SectionTitle size="title">{m.footer_complaints()}</SectionTitle>
        <PlainText size="lg">{legal.complaints}</PlainText>
      </Section>
    </div>
  )
}

export function HelpPage({ help }: { help: Help }) {
  const { policy, seller } = help
  return (
    <Page size="full">
      <div className="flex flex-col gap-sec">
        <div className="flex flex-col gap-8">
          <PageHeading
            size="display"
            title={m.help_heading()}
            lead={m.help_answers({
              from: policy.opensAt,
              to: policy.closesAt,
            })}
          >
            <ButtonLink
              variant="inverse"
              size="lg"
              render={<Link {...zalo(seller.zalo)} />}
            >
              <ZaloIcon />
              {m.footer_zalo()}
            </ButtonLink>
          </PageHeading>
          <Parts help={help} />
        </div>
        <Delivery {...help} />
        <Warranty policy={policy} />
        <Returns policy={policy} />
        <Questions faqs={help.faqs} seller={seller} />
        <Showrooms
          showrooms={help.showrooms}
          opening={help.opening}
          policy={policy}
        />
        <Legal seller={seller} legal={help.legal} />
      </div>
    </Page>
  )
}
