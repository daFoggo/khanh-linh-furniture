import { AsyncLocalStorage } from "node:async_hooks"

const outsideRequests = AsyncLocalStorage.snapshot()

function frozenForEveryone<T>(value: T): T {
  if (Array.isArray(value) || value?.constructor === Object) {
    for (const item of Object.values(value)) frozenForEveryone(item)
    Object.freeze(value)
  }
  return value
}

export function shared<T>(
  read: () => Promise<T>,
  seconds: number
): () => Promise<T> {
  let kept: { value: Promise<T>; until: number } | undefined
  return () => {
    if (kept && Date.now() < kept.until) return kept.value
    const value = outsideRequests(read).then(frozenForEveryone)
    if (seconds > 0) {
      kept = { value, until: Date.now() + seconds * 1000 }
      value.catch(() => {
        if (kept?.value === value) kept = undefined
      })
    }
    return value
  }
}
