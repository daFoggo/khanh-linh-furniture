import { Link } from "@tanstack/react-router"
import { EmailText } from "@workspace/ui/components/plain-text"
import {
  SiteFooter,
  SiteFooterEnd,
  SiteFooterGroup,
  SiteFooterNumber,
} from "@workspace/ui/components/site-footer"
import { SiteBrand, SiteBrandName } from "@workspace/ui/components/site-header"

import { env } from "@/env"
import { m } from "@/paraglide/messages"
import {
  articles,
  help,
  kind,
  mail,
  phone,
  readablePhone,
  zalo,
} from "@/lib/addresses"
import type { Shell } from "../queries"

const column = "basis-[10em]"

export function ShopFooter({
  shell: { kinds, seller, policy },
}: {
  shell: Pick<Shell, "kinds" | "seller" | "policy">
}) {
  return (
    <SiteFooter className="mt-auto">
      <SiteFooterGroup
        className="basis-full lg:grow-2 lg:basis-[16em]"
        label={m.footer_contact()}
      >
        <SiteFooterNumber render={<Link {...phone(seller.phone)} />}>
          {readablePhone(seller.phone)}
        </SiteFooterNumber>
        <div>{m.help_hours({ from: policy.opensAt, to: policy.closesAt })}</div>
        <Link {...zalo(seller.zalo)}>{m.footer_zalo()}</Link>
        <Link {...mail(seller.email)}>
          <div>
            <EmailText>{seller.email}</EmailText>
          </div>
        </Link>
      </SiteFooterGroup>
      {kinds.length > 0 && (
        <SiteFooterGroup className={column} label={m.nav_products()}>
          {kinds.map(({ slug, name }) => (
            <Link key={slug} {...kind(slug)}>
              {name}
            </Link>
          ))}
        </SiteFooterGroup>
      )}
      <SiteFooterGroup className={column} label={m.nav_help()}>
        <Link {...help("giao-hang")}>{m.footer_delivery()}</Link>
        <Link {...help("bao-hanh")}>{m.footer_warranty()}</Link>
        <Link {...help("doi-tra")}>{m.footer_returns()}</Link>
        <Link {...help("hoi-dap")}>{m.footer_questions()}</Link>
        <Link {...help("showroom")}>{m.footer_showrooms()}</Link>
        <Link {...articles}>{m.articles_title()}</Link>
      </SiteFooterGroup>
      <SiteFooterGroup className={column} label={m.footer_seller()}>
        <div>{seller.name}</div>
        {seller.address && <div>{seller.address}</div>}
        {seller.taxCode && (
          <div>{m.footer_tax_code({ code: seller.taxCode })}</div>
        )}
        <Link {...help("quyen-rieng-tu")}>{m.footer_privacy()}</Link>
        <Link {...help("khieu-nai")}>{m.footer_complaints()}</Link>
      </SiteFooterGroup>
      <SiteFooterEnd>
        <SiteBrand render={<Link to="/" />}>
          <SiteBrandName>{env.VITE_APP_TITLE}</SiteBrandName>
        </SiteBrand>
      </SiteFooterEnd>
    </SiteFooter>
  )
}
