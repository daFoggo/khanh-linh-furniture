const limit = 5
const windowMs = 15 * 60_000

export function createAttempts() {
  // shortcut: counted in this process and lost when it restarts, move to Postgres when an app runs on several servers
  const tries = new Map<string, { count: number; until: number }>()

  return {
    take(key: string) {
      const now = Date.now()
      for (const [other, { until }] of tries) {
        if (until <= now) tries.delete(other)
      }
      const entry = tries.get(key) ?? { count: 0, until: now + windowMs }
      if (entry.count >= limit) return undefined
      tries.set(key, entry)
      const { until } = entry
      entry.count += 1
      if (entry.count === limit) entry.until = now + windowMs
      return function giveBack() {
        if (entry.count === limit) entry.until = until
        entry.count -= 1
        if (entry.count === 0 && tries.get(key) === entry) tries.delete(key)
      }
    },
    clear: (key: string) => tries.delete(key),
  }
}
export type Attempts = ReturnType<typeof createAttempts>
