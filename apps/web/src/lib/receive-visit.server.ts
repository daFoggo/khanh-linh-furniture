import { addressKey } from "@workspace/auth/address-key"
import { readBody } from "@workspace/core/request/read-body"
import type { Db } from "@workspace/db/client"
import { vietnamToday } from "@workspace/db/promotions"
import { maxCartItems } from "@workspace/db/shop"
import { findProductId } from "@workspace/db/shop-reader"
import { type VisitDevice, visitKinds } from "@workspace/db/visit"
import {
  addVisit,
  countVisitsToday,
  maxVisitsPerDay,
} from "@workspace/db/visits"
import { isbot } from "isbot"
import { z } from "zod/mini"

import { visitSource } from "./visit-source"

const maxBytes = 2048
const timeoutMs = 10_000
const maxPerMinute = 60
const maxPerDay = 2000

const text = z.nullish(z.string())
const visitSchema = z.object({
  kind: z.enum(visitKinds),
  path: z.string().check(z.maxLength(500), z.regex(/^\/[!-"$->@-~]*$/)),
  products: z.nullish(z.string().check(z.regex(/^\d{1,9}(,\d{1,9})*$/))),
  source: text,
  utmSource: text,
  utmCampaign: text,
})

const answer = (status: number) => new Response(null, { status })

function parseJson(bytes: Uint8Array): unknown {
  try {
    return JSON.parse(new TextDecoder().decode(bytes))
  } catch {
    return undefined
  }
}

const short = (value: string | null | undefined) =>
  value?.replaceAll("\0", "").trim().slice(0, 100) || null

const sourceOf = (value: string | null | undefined) => {
  const address = short(value)
  return address && visitSource(address)
}

function deviceOf(browser: string): VisitDevice {
  if (/Mobi/.test(browser) && !/iPad|Tablet/.test(browser)) return "phone"
  return /iPad|Tablet|Android/.test(browser) ? "tablet" : "desktop"
}

function createLimits(db: Db) {
  // shortcut: counted in this process, so an address starts again when it restarts, move to Postgres when web runs on several servers
  type Used = { minute: number; inMinute: number; inDay: number }
  let day = ""
  let addresses = new Map<string, Used>()
  let site: Promise<{ count: number }> | undefined

  return async function take(address: string, now: Date) {
    const today = vietnamToday(now)
    if (today !== day) {
      day = today
      addresses = new Map()
      site = undefined
    }
    site ??= countVisitsToday(db, now).then((count) => ({ count }))
    const ofToday = addresses
    const total = await site.catch((error: unknown) => {
      site = undefined
      throw error
    })
    const key = addressKey(address)
    const minute = Math.floor(now.getTime() / 60_000)
    const used = ofToday.get(key) ?? { minute, inMinute: 0, inDay: 0 }
    if (used.minute !== minute) {
      used.minute = minute
      used.inMinute = 0
    }
    if (
      total.count >= maxVisitsPerDay ||
      used.inMinute >= maxPerMinute ||
      used.inDay >= maxPerDay
    )
      return undefined
    total.count += 1
    used.inMinute += 1
    used.inDay += 1
    ofToday.set(key, used)
    return function giveBack() {
      total.count -= 1
    }
  }
}

export function createVisitHandler({
  db,
  ownHost,
  readAddress,
  isSignedIn,
}: {
  db: Db
  ownHost: string
  readAddress: () => string | undefined
  isSignedIn: () => Promise<boolean>
}) {
  const take = createLimits(db)

  async function store(
    { kind, path, products, ...first }: z.infer<typeof visitSchema>,
    browser: string
  ) {
    const now = new Date()
    const address = readAddress() ?? ""
    const giveBack = await take(address, now)
    if (!giveBack) return
    try {
      const slug = /^\/san-pham\/([^/]+)$/.exec(path)?.[1]
      const seen =
        kind !== "zalo" && slug ? await findProductId(db, slug) : undefined
      const source = sourceOf(first.source)
      await addVisit(
        db,
        {
          address,
          browser,
          kind,
          path,
          products:
            kind === "zalo"
              ? (products?.split(",", maxCartItems).map(Number) ?? [])
              : seen === undefined
                ? []
                : [seen],
          device: deviceOf(browser),
          source: source === visitSource(ownHost) ? null : source,
          utmSource: sourceOf(first.utmSource),
          utmCampaign: short(first.utmCampaign),
        },
        now
      )
    } catch (error) {
      giveBack()
      throw error
    }
  }

  return async function receiveVisit(request: Request) {
    if (request.headers.get("Sec-Fetch-Site") !== "same-origin")
      return answer(403)
    const raw = await readBody(request, maxBytes, timeoutMs)
    if (raw === "too_large") return answer(413)
    if (raw === "too_slow") return answer(408)
    if (raw === "aborted") return answer(499)
    const { data } = visitSchema.safeParse(parseJson(raw))
    if (!data) return answer(400)
    const browser = request.headers.get("User-Agent")
    if (!browser || isbot(browser) || (await isSignedIn())) return answer(204)
    try {
      await store(data, browser)
    } catch (error) {
      console.error("[visit] could not be stored", error)
    }
    return answer(204)
  }
}
