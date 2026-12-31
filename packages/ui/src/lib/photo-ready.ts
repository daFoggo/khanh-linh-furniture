export type Source = { src: string; srcSet?: string; sizes?: string }

const asked = new Map<string, Promise<void>>()
const ready = Promise.resolve()

/* Resolves when the browser can draw this photo. The same promise comes back for the same three values, so that `use` can wait for it: another `sizes` may load another file. A broken photo counts as ready, and the server never waits. */
export function photoReady({ src, srcSet, sizes }: Source): Promise<void> {
  if (typeof Image === "undefined") return ready
  const key = JSON.stringify([src, srcSet, sizes])
  const known = asked.get(key)
  if (known) return known
  const image = new Image()
  if (sizes) image.sizes = sizes
  if (srcSet) image.srcset = srcSet
  image.src = src
  const promise = image.decode().catch(() => {})
  asked.set(key, promise)
  return promise
}
