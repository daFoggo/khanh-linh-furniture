import {
  IconArmchair,
  IconArrowUpRight,
  IconCreditCard,
  IconMessageCircle,
  IconShieldCheck,
  IconTruckDelivery,
} from "@tabler/icons-react"
import { Link } from "@tanstack/react-router"
import { days, money } from "@workspace/db/marks"
import type { Settings } from "@workspace/db/settings"
import { ButtonLink } from "@workspace/ui/components/button"
import {
  Feature,
  FeatureCaption,
  FeatureFigure,
  FeatureLink,
  FeatureText,
  FeatureTitle,
} from "@workspace/ui/components/feature"
import {
  Section,
  SectionActions,
  SectionHeader,
  SectionTitle,
} from "@workspace/ui/components/section"
import type { ShapeName } from "@workspace/ui/components/shape"
import { tones, type Tone } from "@workspace/ui/lib/tone"
import { cn } from "@workspace/ui/lib/utils"
import type { ReactNode } from "react"

import { help, zalo as zaloPage } from "@/lib/addresses"
import { m } from "@/paraglide/messages"

const list = new Intl.ListFormat("vi-VN")

function watchPromises(node: HTMLDivElement | null) {
  if (
    !node ||
    typeof IntersectionObserver === "undefined" ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  )
    return undefined
  const rect = node.getBoundingClientRect()
  if (rect.top < window.innerHeight) return undefined
  node.dataset.reveal = "wait"
  const observer = new IntersectionObserver(
    ([entry]) => {
      if (!entry?.isIntersecting) return
      node.dataset.reveal = "in"
      observer.disconnect()
    },
    { threshold: 0.1 }
  )
  observer.observe(node)
  return () => observer.disconnect()
}

function ShopPromise({
  tone,
  shape,
  icon,
  part,
  title,
  children,
}: {
  tone: Tone
  shape: ShapeName
  icon: ReactNode
  part: string
  title: string
  children?: ReactNode
}) {
  return (
    <Feature className="max-sm:flex-row">
      <FeatureFigure
        shape={shape}
        className={cn(tones[tone], "mt-4 ml-4 sm:mt-6 sm:ml-6")}
      >
        {icon}
      </FeatureFigure>
      <FeatureCaption>
        <FeatureTitle>
          <FeatureLink render={<Link {...help(part)} />}>{title}</FeatureLink>
        </FeatureTitle>
        {children && <FeatureText>{children}</FeatureText>}
      </FeatureCaption>
      <IconArrowUpRight
        aria-hidden="true"
        className="absolute top-6 right-6 transition-[translate,color] duration-300 ease-bouncy motion-safe:group-hover/feature:translate-x-1 motion-safe:group-hover/feature:-translate-y-1 max-sm:hidden"
      />
    </Feature>
  )
}

export function ShopPromises({
  policy,
  zalo,
  showrooms,
}: {
  policy: Settings["policy"]
  zalo: string
  showrooms: string[]
}) {
  return (
    <Section>
      <SectionHeader>
        <div className="flex flex-col gap-2">
          <SectionTitle>{m.home_before()}</SectionTitle>
          <FeatureText>
            {m.help_answers({ from: policy.opensAt, to: policy.closesAt })}
          </FeatureText>
        </div>
        <SectionActions>
          <ButtonLink variant="secondary" render={<Link {...zaloPage(zalo)} />}>
            <IconMessageCircle data-icon="inline-start" aria-hidden="true" />
            {m.footer_zalo()}
          </ButtonLink>
        </SectionActions>
      </SectionHeader>
      <div
        ref={watchPromises}
        className="grid grid-cols-1 gap-gap sm:grid-cols-2 lg:auto-cols-fr lg:grid-flow-col lg:grid-cols-none"
      >
        <ShopPromise
          tone="sky"
          shape="cookie4"
          icon={<IconTruckDelivery aria-hidden="true" />}
          part="giao-hang"
          title={m.home_delivery({ days: days(policy.cityDays) })}
        >
          {policy.freeShippingFrom === 0 || policy.shippingFee === 0
            ? m.home_delivery_free()
            : m.home_delivery_from({ amount: money(policy.freeShippingFrom) })}
        </ShopPromise>
        {(policy.frameWarrantyMonths > 0 || policy.otherWarrantyMonths > 0) && (
          <ShopPromise
            tone="leaf"
            shape="gem"
            icon={<IconShieldCheck aria-hidden="true" />}
            part="bao-hanh"
            title={
              policy.frameWarrantyMonths > 0
                ? m.home_warranty({ months: policy.frameWarrantyMonths })
                : m.home_warranty_only_other({
                    months: policy.otherWarrantyMonths,
                  })
            }
          >
            {policy.frameWarrantyMonths > 0 &&
              policy.otherWarrantyMonths > 0 &&
              m.home_warranty_rest({ months: policy.otherWarrantyMonths })}
          </ShopPromise>
        )}
        <ShopPromise
          tone="blush"
          shape="clover"
          icon={<IconCreditCard aria-hidden="true" />}
          part="hoi-dap"
          title={
            policy.depositPercent > 0
              ? m.home_deposit({ percent: policy.depositPercent })
              : m.home_no_deposit()
          }
        >
          {m.home_deposit_rest()}
        </ShopPromise>
        {showrooms.length > 0 && (
          <ShopPromise
            tone="butter"
            shape="sunny"
            icon={<IconArmchair aria-hidden="true" />}
            part="showroom"
            title={m.home_showrooms()}
          >
            {m.home_showrooms_where({
              places: list.format(showrooms),
              from: policy.opensAt,
              to: policy.closesAt,
            })}
          </ShopPromise>
        )}
      </div>
    </Section>
  )
}
