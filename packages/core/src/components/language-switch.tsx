import { useLocation } from "@tanstack/react-router"
import { ButtonLink } from "@workspace/ui/components/button"
import { ButtonGroup } from "@workspace/ui/components/button-group"
import { VisuallyHidden } from "@workspace/ui/components/visually-hidden"

const nameOf = (locale: string) =>
  new Intl.DisplayNames(locale, {
    type: "language",
    languageDisplay: "standard",
  }).of(locale)

export function LanguageSwitch<Locale extends string>({
  label,
  locales,
  current,
  localize,
}: {
  label: string
  locales: readonly Locale[]
  current: Locale
  localize: (href: string, options: { locale: Locale }) => string
}) {
  const href = useLocation({
    select: ({ publicHref, searchStr }) =>
      publicHref.replace(/[?#].*/s, "") + searchStr,
  })

  return (
    <ButtonGroup variant="spaced" aria-label={label}>
      {locales.map((locale) => (
        <ButtonLink
          key={locale}
          variant="outline"
          size="sm"
          href={localize(href, { locale })}
          lang={locale}
          hrefLang={locale}
          aria-current={locale === current || undefined}
        >
          {locale.toUpperCase()}
          <VisuallyHidden>{nameOf(locale)}</VisuallyHidden>
        </ButtonLink>
      ))}
    </ButtonGroup>
  )
}
