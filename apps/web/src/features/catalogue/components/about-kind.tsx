import { FeatureText } from "@workspace/ui/components/feature"
import { Section, SectionTitle } from "@workspace/ui/components/section"

import { PhotoLinks } from "@/components/photo-links"
import { article } from "@/lib/addresses"
import { toneOf } from "@/lib/tone"
import { m } from "@/paraglide/messages"
import type { Products } from "../queries"

export function AboutKind({
  about: { sum, tint, guide, posts },
}: {
  about: NonNullable<Products["about"]>
}) {
  const links = posts.map(({ slug, title, cover }) => ({
    slug,
    name: title,
    link: article(slug),
    photo: cover,
  }))
  return (
    <div className="mt-8 flex flex-col gap-10 md:mt-10 md:gap-16">
      {guide ? (
        <Section
          surface="tone"
          tone={toneOf(tint) ?? "butter"}
          className="lg:grid lg:grid-cols-2 lg:gap-x-12"
        >
          <div className="flex flex-col gap-4">
            <SectionTitle>{guide.question}</SectionTitle>
            <FeatureText tone="default">{guide.answer}</FeatureText>
            <FeatureText>{sum}</FeatureText>
          </div>
          {links.length > 0 && (
            <div className="flex flex-col gap-3">
              <h3 className="text-title">{m.kind_articles()}</h3>
              <PhotoLinks links={links} />
            </div>
          )}
        </Section>
      ) : (
        <FeatureText>{sum}</FeatureText>
      )}
      {!guide && links.length > 0 && (
        <Section>
          <SectionTitle>{m.kind_articles()}</SectionTitle>
          <PhotoLinks links={links} />
        </Section>
      )}
    </div>
  )
}
