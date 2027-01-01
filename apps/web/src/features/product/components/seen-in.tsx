import { Section, SectionTitle } from "@workspace/ui/components/section"

import { PhotoLinks } from "@/components/photo-links"
import type { PhotoLink } from "@/components/photo-links"
import { article, room } from "@/lib/addresses"
import { m } from "@/paraglide/messages"
import type { PageProduct } from "../queries"

function Links({ title, links }: { title: string; links: PhotoLink[] }) {
  if (links.length === 0) return null
  return (
    <Section className="lg:only:grid lg:only:grid-cols-2 lg:only:gap-x-12">
      <SectionTitle size="title">{title}</SectionTitle>
      <PhotoLinks links={links} />
    </Section>
  )
}

export function SeenIn({
  product: { rooms, posts },
}: {
  product: PageProduct
}) {
  if (rooms.length + posts.length === 0) return null
  return (
    <div className="grid grid-cols-1 gap-x-12 gap-y-sec lg:has-[>:nth-child(2)]:grid-cols-2">
      <Links
        title={m.product_in_rooms()}
        links={rooms.map((item) => ({ ...item, link: room(item.slug) }))}
      />
      <Links
        title={m.product_in_articles()}
        links={posts.map(({ slug, title, cover }) => ({
          slug,
          name: title,
          link: article(slug),
          photo: cover,
        }))}
      />
    </div>
  )
}
