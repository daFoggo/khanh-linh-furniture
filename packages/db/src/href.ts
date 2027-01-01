const unsafeInHref = /[\s\\\p{Cc}\p{Cf}\p{Cs}]/u
const ownSite = "https://own.invalid"

export function isSafeHref(href: string) {
  if (
    href.length > 2000 ||
    unsafeInHref.test(href) ||
    !URL.canParse(href, ownSite)
  )
    return false
  return href.startsWith("/")
    ? !href.startsWith("//") &&
        !new URL(href, ownSite).pathname.startsWith("//")
    : /^(https:\/\/[^/?#]|tel:.|mailto:.)/i.test(href)
}
