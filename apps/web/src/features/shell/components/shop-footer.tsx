import { Link } from "@tanstack/react-router"
import { EmailText } from "@workspace/ui/components/plain-text"
import {
  SiteFooter,
  SiteFooterEnd,
  SiteFooterGroup,
} from "@workspace/ui/components/site-footer"
import { SiteBrand } from "@workspace/ui/components/site-header"

import { env } from "@/env"
import { m } from "@/paraglide/messages"
import { help, kind, mail, phone, readablePhone, zalo } from "../addresses"
import type { Shell } from "../queries"

const column = "basis-[10em]"

export function ShopFooter({
  shell: { kinds, seller },
}: {
  shell: Pick<Shell, "kinds" | "seller">
}) {
  return (
    <SiteFooter className="mt-auto">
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
      </SiteFooterGroup>
      <SiteFooterGroup className={column} label={m.footer_contact()}>
        <Link {...phone(seller.phone)}>{readablePhone(seller.phone)}</Link>
        <Link {...mail(seller.email)}>
          <div>
            <EmailText>{seller.email}</EmailText>
          </div>
        </Link>
        <Link {...zalo(seller.zalo)}>{m.footer_zalo()}</Link>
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
        <SiteBrand render={<Link to="/" />}>{env.VITE_APP_TITLE}</SiteBrand>
      </SiteFooterEnd>
    </SiteFooter>
  )
}
