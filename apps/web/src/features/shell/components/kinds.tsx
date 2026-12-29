import { Link } from "@tanstack/react-router"
import { photoUrl } from "@workspace/db/photo-sizes"
import { Cutout } from "@workspace/ui/components/cutout"
import {
  ShapeNav,
  ShapeNavFigure,
  ShapeNavLabel,
  ShapeNavLink,
} from "@workspace/ui/components/shape-nav"

import { m } from "@/paraglide/messages"
import { bestSellers as bestSellersPage, everything, kind } from "../addresses"
import type { Shell } from "../queries"

const smallestPhoto = 400
const besideItsName = ""

function KindPhoto({ photo }: { photo: Shell["bestSellers"]["photo"] }) {
  if (!photo?.box) return null
  return (
    <Cutout
      src={photoUrl(photo.id, Math.min(smallestPhoto, photo.width))}
      alt={besideItsName}
      width={photo.width}
      height={photo.height}
      frame={photo.box}
      scale={74}
    />
  )
}

export function Kinds({
  shell: { kinds, bestSellers, productCount },
}: {
  shell: Pick<Shell, "kinds" | "bestSellers" | "productCount">
}) {
  return (
    <ShapeNav size="lg" aria-label={m.nav_kinds()}>
      {bestSellers.count > 0 && (
        <ShapeNavLink tone="butter" render={<Link {...bestSellersPage} />}>
          <ShapeNavFigure shape="sunny" active="flower">
            <KindPhoto photo={bestSellers.photo} />
          </ShapeNavFigure>
          <ShapeNavLabel>{m.nav_best_sellers()}</ShapeNavLabel>
        </ShapeNavLink>
      )}
      {kinds.map(
        ({ slug, name, tone, shape, activeShape, photo }) =>
          shape && (
            <ShapeNavLink
              key={slug}
              tone={tone}
              render={<Link {...kind(slug)} />}
            >
              <ShapeNavFigure shape={shape} active={activeShape}>
                <KindPhoto photo={photo} />
              </ShapeNavFigure>
              <ShapeNavLabel>{name}</ShapeNavLabel>
            </ShapeNavLink>
          )
      )}
      {productCount > 0 && (
        <ShapeNavLink render={<Link {...everything} />}>
          <ShapeNavFigure shape="circle" active="cookie12">
            {productCount}
          </ShapeNavFigure>
          <ShapeNavLabel>{m.nav_everything()}</ShapeNavLabel>
        </ShapeNavLink>
      )}
    </ShapeNav>
  )
}
