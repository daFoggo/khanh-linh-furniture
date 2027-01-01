type Statement = {
  bind: (...values: (number | null)[]) => Statement
  first: () => Promise<Record<string, unknown> | null>
  run: () => Promise<{ meta: { changes: number } }>
}

export type Env = {
  DB: { prepare: (sql: string) => Statement }
  WATCH_URL: string
  TELEGRAM_BOT_TOKEN: string
  TELEGRAM_CHAT_ID: string
}

export type World = {
  fetch: (url: string, init: RequestInit) => Promise<Response>
  now: () => number
  sleep: (milliseconds: number) => Promise<void>
}

const homeText = "Nội thất có sẵn, giao và lắp tận nhà"
const notOpenText = "Shop chưa mở web"

const tries = 3
const tryTimeout = 9_000
const pause = 5_000
const sendTimeout = 10_000
const lease = 30_000

async function look(url: string, world: World): Promise<string | undefined> {
  try {
    const response = await world.fetch(url, {
      cache: "no-store",
      signal: AbortSignal.timeout(tryTimeout),
    })
    const body = await response.text()
    if (response.status === 200 && body.includes(homeText)) return undefined
    if (response.status === 503 && body.includes(notOpenText)) return undefined
    return response.status === 200
      ? "trang trả về không phải trang chủ"
      : `máy trả mã ${response.status}`
  } catch {
    return "không có trả lời"
  }
}

async function send(env: Env, world: World, text: string) {
  try {
    const response = await world.fetch(
      `https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`,
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          chat_id: env.TELEGRAM_CHAT_ID,
          parse_mode: "HTML",
          text,
        }),
        signal: AbortSignal.timeout(sendTimeout),
      }
    )
    if (response.ok) return true
    console.error("Telegram did not take the message:", response.status)
  } catch {
    console.error("Telegram did not answer")
  }
  return false
}

const escapeHtml = (text: string) =>
  text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")

const clock = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "Asia/Ho_Chi_Minh",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
})

function span(milliseconds: number) {
  const seconds = Math.round(milliseconds / 1000)
  const parts = [
    [Math.floor(seconds / 3600), "giờ"],
    [Math.floor(seconds / 60) % 60, "phút"],
    [seconds % 60, "giây"],
  ] as const
  const said = parts.filter(([count]) => count > 0)
  return said.map(([count, unit]) => `${count} ${unit}`).join(" ") || "0 giây"
}

export async function check(env: Env, world: World): Promise<void> {
  if (!env.WATCH_URL) throw new Error("WATCH_URL is not set")
  const started = world.now()
  let problem = await look(env.WATCH_URL, world)
  for (let attempt = 1; problem !== undefined && attempt < tries; attempt++) {
    // oxlint-disable-next-line no-await-in-loop -- one try after the other
    await world.sleep(pause)
    // oxlint-disable-next-line no-await-in-loop -- one try after the other
    problem = await look(env.WATCH_URL, world)
  }
  const down = problem !== undefined

  const sql = (text: string, ...values: (number | null)[]) =>
    env.DB.prepare(text).bind(...values)
  const row = await sql(
    "SELECT failing_since, told FROM watch WHERE id = 1"
  ).first()
  if (!row) throw new Error("The row of the table watch is missing")
  const told = row.told === 1
  const since =
    typeof row.failing_since === "number" ? row.failing_since : undefined

  if (!down && !told) {
    if (since !== undefined) {
      await sql(
        "UPDATE watch SET failing_since = NULL WHERE id = 1 AND told = 0"
      ).run()
    }
    return
  }
  if (down && since === undefined) {
    await sql(
      "UPDATE watch SET failing_since = ? WHERE id = 1 AND failing_since IS NULL",
      started
    ).run()
  }
  if (down === told) return

  const now = world.now()
  const claim = await sql(
    "UPDATE watch SET busy_until = ? WHERE id = 1 AND told = ? AND busy_until <= ?",
    now + lease,
    Number(told),
    now
  ).run()
  if (claim.meta.changes === 0) return

  const from = since ?? started
  const text = down
    ? `🔴 <b>Web không mở được</b>\nTừ ${clock.format(from)}, ${problem}.\n${escapeHtml(env.WATCH_URL)}`
    : `🟢 <b>Web đã mở lại</b>\nHỏng trong ${span(now - from)}.`

  if (await send(env, world, text)) {
    await sql(
      "UPDATE watch SET told = ?, failing_since = ?, busy_until = 0 WHERE id = 1",
      Number(down),
      down ? from : null
    ).run()
  } else {
    await sql("UPDATE watch SET busy_until = 0 WHERE id = 1").run()
  }
}

export default {
  scheduled: (_controller: unknown, env: Env) =>
    check(env, {
      fetch: (url, init) => fetch(url, init),
      now: () => Date.now(),
      sleep: (milliseconds) =>
        new Promise((resolve) => setTimeout(resolve, milliseconds)),
    }),
}
