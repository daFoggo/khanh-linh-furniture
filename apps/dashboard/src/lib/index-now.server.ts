import { env } from "@workspace/core/env"
import {
  indexNowEndpoint,
  indexNowKey,
} from "@workspace/core/request/index-now"
import { describeError, writeLine } from "@workspace/core/request/log"
import { db } from "@workspace/db/instance"
import { readPublicPaths } from "@workspace/db/public-address"
import type { PublicKind } from "@workspace/db/public-address"

const patienceMs = 5000

async function announce(kind: PublicKind, id: number, isLeaving: boolean) {
  const { protocol, host, origin } = new URL(env.APP_URL)
  if (protocol !== "https:") return
  const paths = await readPublicPaths(db, kind, id, { isLeaving })
  if (paths.length === 0) return
  const response = await fetch(indexNowEndpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({
      host,
      key: indexNowKey,
      keyLocation: `${origin}/${indexNowKey}.txt`,
      urlList: paths.map((path) => origin + path),
    }),
    signal: AbortSignal.timeout(patienceMs),
  })
  await response.body?.cancel()
  if (!response.ok) throw new Error(`IndexNow answered ${response.status}`)
}

export function tellSearchEngines(
  kind: PublicKind,
  id: number,
  { isLeaving = false } = {}
) {
  announce(kind, id, isLeaving).catch((error: unknown) => {
    writeLine({
      kind: "index-now",
      about: `${kind} ${id}`,
      ...describeError(
        error instanceof Error ? error : new Error(String(error))
      ),
    })
  })
}
