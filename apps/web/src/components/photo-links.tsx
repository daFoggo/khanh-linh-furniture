import { Link } from "@tanstack/react-router"
import type { LinkProps } from "@tanstack/react-router"
import type { ShopPhoto } from "@workspace/db/shop"
import {
  ItemContent,
  ItemLink,
  ItemLinks,
  ItemMedia,
  ItemTitle,
} from "@workspace/ui/components/item"
import { Photo } from "@workspace/ui/components/photo"

import { photoSource } from "@/lib/photo"

const besideItsName = ""

export type PhotoLink = {
  slug: string
  name: string
  link: LinkProps
  photo: Pick<ShopPhoto, "id" | "width" | "height" | "focusX" | "focusY">
}

export function PhotoLinks({ links }: { links: PhotoLink[] }) {
  return (
    <ItemLinks>
      {links.map(({ slug, name, link, photo }) => (
        <ItemLink key={slug} size="lg" render={<Link {...link} />}>
          <ItemMedia variant="photo" className="size-16 md:size-18">
            <Photo
              {...photoSource({ ...photo, alt: besideItsName }, "4.5rem")}
              focusX={photo.focusX}
              focusY={photo.focusY}
            />
          </ItemMedia>
          <ItemContent>
            <ItemTitle>{name}</ItemTitle>
          </ItemContent>
        </ItemLink>
      ))}
    </ItemLinks>
  )
}
