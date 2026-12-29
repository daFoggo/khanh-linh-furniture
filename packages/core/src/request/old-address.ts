export function movedAddress(address: string) {
  const { pathname, search } = new URL(address)
  const found = /^(\/dashboard)?\/vi(?:\/+(.*))?$/.exec(pathname)
  if (!found) return undefined
  const [, base = "", path = ""] = found
  return `${base}/${path}${search}`
}
