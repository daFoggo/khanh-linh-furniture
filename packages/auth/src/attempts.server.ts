import { isIPv4, isIPv6 } from "node:net"

const windowMs = 15 * 60_000

function parseIPv6Part(part: string) {
  if (!part) return []
  const groups: number[] = []
  for (const segment of part.split(":")) {
    if (segment.includes(".")) {
      const [a = 0, b = 0, c = 0, d = 0] = segment.split(".").map(Number)
      groups.push((a << 8) | b, (c << 8) | d)
    } else {
      groups.push(Number.parseInt(segment, 16))
    }
  }
  return groups
}

export function addressKey(address: string): string {
  const trimmed = address.trim()
  if (!trimmed || isIPv4(trimmed)) return trimmed
  const bare = trimmed.split("%")[0] ?? ""
  if (!isIPv6(bare)) return trimmed
  const [leftRaw = "", rightRaw] = bare.split("::")
  const left = parseIPv6Part(leftRaw)
  const right = rightRaw === undefined ? [] : parseIPv6Part(rightRaw)
  const groups =
    rightRaw === undefined
      ? left
      : [
          ...left,
          ...Array<number>(Math.max(0, 8 - left.length - right.length)).fill(0),
          ...right,
        ]
  const [g0 = 0, g1 = 0, g2 = 0, g3 = 0, g4 = 0, g5 = 0, g6 = 0, g7 = 0] =
    groups
  if (
    g0 === 0 &&
    g1 === 0 &&
    g2 === 0 &&
    g3 === 0 &&
    g4 === 0 &&
    g5 === 0xffff
  ) {
    return `${g6 >> 8}.${g6 & 0xff}.${g7 >> 8}.${g7 & 0xff}`
  }
  return `${g0.toString(16)}:${g1.toString(16)}:${g2.toString(16)}:${g3.toString(16)}::/64`
}

export const networkKey = (key: string) =>
  key.endsWith("::/64")
    ? `${key.split(":").slice(0, 3).join(":")}::/48`
    : undefined

export function createAttempts(limit = 5) {
  // shortcut: counted in this process and lost when it restarts, move to Postgres when an app runs on several servers
  const tries = new Map<
    string,
    { count: number; until: number; announced: boolean }
  >()

  return {
    take(key: string) {
      const now = Date.now()
      for (const [other, { until }] of tries) {
        if (until <= now) tries.delete(other)
      }
      const entry = tries.get(key) ?? {
        count: 0,
        until: now + windowMs,
        announced: false,
      }
      if (entry.count >= limit) return undefined
      tries.set(key, entry)
      const { until } = entry
      entry.count += 1
      if (entry.count === limit) entry.until = now + windowMs
      let returned = false
      return function giveBack() {
        if (returned) return
        returned = true
        if (entry.count === limit) {
          entry.until = until
          entry.announced = false
        }
        entry.count -= 1
        if (entry.count === 0 && tries.get(key) === entry) tries.delete(key)
      }
    },
    justBlocked(key: string) {
      const entry = tries.get(key)
      if (!entry || entry.count < limit || entry.announced) return false
      entry.announced = true
      return true
    },
    clear: (key: string) => tries.delete(key),
  }
}
export type Attempts = ReturnType<typeof createAttempts>
