import { sleep } from "k6"
import exec from "k6/execution"
import { parseHTML } from "k6/html"
import http from "k6/http"
import { Counter, Trend } from "k6/metrics"

const base = "http://web:3000"
const { SCENE, SUGGEST_ID } = __ENV
const duration = __ENV.DURATION || "5m"
const stepDuration = __ENV.STEP || "30s"
const stepRate = Number(__ENV.STEP_RATE || 2)
const steps = Number(__ENV.STEPS || 25)
const seconds = (text) =>
  [...text.matchAll(/(\d+)([ms])/g)].reduce(
    (sum, [, n, unit]) => sum + n * (unit === "m" ? 60 : 1),
    0
  )

const shareInPercent = [
  ["home", 25],
  ["category", 25],
  ["product", 25],
  ["suggest", 10],
  ["search", 5],
  ["room", 5],
  ["article", 5],
]
const kinds = [...shareInPercent.map(([kind]) => kind), "after"]

const viewTime = new Trend("view_ms", true)
const views = new Counter("views")
const failures = new Counter("failures")
const serverErrors = new Counter("server_errors")

const visitors = (vus, more) => ({
  executor: "constant-vus",
  vus,
  duration,
  exec: "visit",
  ...more,
})
const burst = (vus, run, startTime) => ({
  executor: "per-vu-iterations",
  vus,
  iterations: 1,
  exec: run,
  startTime,
})

const scenarios = {
  a: { a: visitors(50) },
  b: { home: burst(50, "home", "0s"), mixed: burst(50, "once", "60s") },
  c: Object.fromEntries(
    Array.from({ length: steps }, (_, i) => [
      `step${i + 1}`,
      {
        executor: "constant-arrival-rate",
        rate: (i + 1) * stepRate,
        timeUnit: "1s",
        duration: stepDuration,
        startTime: `${i * seconds(stepDuration)}s`,
        preAllocatedVUs: 50,
        maxVUs: 500,
        gracefulStop: "0s",
        exec: "once",
        tags: { step: String(i + 1) },
      },
    ])
  ),
  d: {
    a: visitors(50),
    searches: {
      executor: "constant-arrival-rate",
      rate: 20,
      timeUnit: "1s",
      duration,
      preAllocatedVUs: 50,
      maxVUs: 500,
      exec: "search",
    },
  },
}[SCENE]

const thresholds = {}
const track = (tag) => {
  thresholds[`view_ms{${tag}}`] = ["max>=0"]
  for (const name of ["views", "failures", "server_errors"])
    thresholds[`${name}{${tag}}`] = ["count>=0"]
}
for (const kind of kinds) track(`kind:${kind}`)
if (SCENE === "c")
  for (let i = 1; i <= steps; i += 1) {
    track(`step:${i}`)
    thresholds[`view_ms{step:${i}}`] = [
      {
        threshold: "p(95)<1000",
        abortOnFail: true,
        delayAbortEval: `${(i - 1) * seconds(stepDuration) + 5}s`,
      },
    ]
  }

export const options = {
  scenarios,
  thresholds,
  summaryTrendStats: ["p(50)", "p(95)", "count"],
  teardownTimeout: "60s",
}

const pick = (list) => list[Math.floor(Math.random() * list.length)]

export function setup() {
  const map = http.get(`${base}/sitemap.xml`)
  const paths = [...map.body.matchAll(/<loc>https?:\/\/[^/]+([^<]*)<\/loc>/g)]
  const all = paths.map(([, path]) => path || "/")
  const under = (...starts) =>
    all.filter((path) => starts.some((start) => path.startsWith(start)))
  const pages = {
    home: ["/"],
    category: under("/danh-muc"),
    product: under("/san-pham/"),
    room: ["/theo-phong", ...under("/theo-phong/")],
    article: ["/ho-tro", ...under("/bai-viet")],
  }
  if (map.status !== 200 || !pages.product.length || !pages.category.length)
    exec.test.abort(`/sitemap.xml gives no pages: ${map.status}`)
  return pages
}

function wordsFromName(pages) {
  const name = pick(pages.product).split("/").pop().split("-")
  const start = Math.floor(Math.random() * name.length)
  return name.slice(start, start + 1 + Math.floor(Math.random() * 3)).join(" ")
}

function photosLoadedFirst(html) {
  const found = new Set()
  parseHTML(html)
    .find('link[rel="preload"][as="image"], img:not([loading="lazy"])')
    .toArray()
    .forEach((element) => {
      const set = element.attr("srcset") || element.attr("imagesrcset")
      const sources = set ? set.split(",").map((s) => s.trim().split(" ")) : []
      const fit =
        sources.find(([, width]) => parseInt(width, 10) >= phoneWidth) ||
        sources.pop()
      const source = fit ? fit[0] : element.attr("src") || element.attr("href")
      if (source && source.startsWith("/anh/")) found.add(source)
    })
  return [...found]
}

const phoneWidth = 800
const headers = { "Accept-Encoding": "gzip, br" }

function view(kind, pages) {
  const started = Date.now()
  let responses
  let ok
  if (kind === "suggest") {
    const payload = JSON.stringify({
      t: {
        t: 10,
        i: 0,
        p: {
          k: ["data"],
          v: [
            {
              t: 10,
              i: 1,
              p: { k: ["q"], v: [{ t: 1, s: wordsFromName(pages) }] },
              o: 0,
            },
          ],
        },
        o: 0,
      },
      f: 127,
      m: [],
    })
    const answer = http.get(
      `${base}/_serverFn/${SUGGEST_ID}?payload=${encodeURIComponent(payload)}`,
      {
        headers: {
          ...headers,
          "x-tsr-serverFn": "true",
          Accept: "application/x-ndjson, application/json",
          "Sec-Fetch-Site": "same-origin",
        },
        tags: { name: "suggest" },
      }
    )
    responses = [answer]
    ok = answer.status === 200 && answer.body.includes('"total"')
  } else {
    const path =
      kind === "search"
        ? `/tim-kiem?q=${encodeURIComponent(wordsFromName(pages))}`
        : pick(pages[kind])
    const page = http.get(`${base}${path}`, {
      headers,
      tags: { name: kind },
    })
    const photos =
      page.status === 200
        ? http.batch(
            photosLoadedFirst(page.body).map((photo) => [
              "GET",
              `${base}${photo}`,
              null,
              { responseType: "none", tags: { name: "photo" } },
            ])
          )
        : []
    responses = [page, ...photos]
    ok = responses.every((response) => response.status === 200)
  }
  const tags = { kind }
  viewTime.add(Date.now() - started, tags)
  views.add(1, tags)
  failures.add(ok ? 0 : 1, tags)
  serverErrors.add(responses.filter(({ status }) => status >= 500).length, tags)
}

function anyKind() {
  let left = Math.random() * 100
  return shareInPercent.find(([, share]) => (left -= share) < 0)[0]
}

export function visit(pages) {
  const longestStartDelay = 5
  if (exec.vu.iterationInScenario === 0)
    sleep(Math.random() * longestStartDelay)
  view(anyKind(), pages)
  sleep(3 + Math.random() * 5)
}

export const once = (pages) => view(anyKind(), pages)
export const home = (pages) => view("home", pages)
export const search = (pages) => view("search", pages)

export function teardown(pages) {
  const secondsToRecover = 10
  sleep(secondsToRecover)
  view("after", { ...pages, after: pages.home })
}

export function handleSummary({ metrics }) {
  const value = (name, key) => metrics[name]?.values[key] ?? 0
  const row = (label, tag) => {
    const count = value(`views{${tag}}`, "count")
    if (!count) return []
    return [
      [
        label,
        count,
        Math.round(value(`view_ms{${tag}}`, "p(50)")),
        Math.round(value(`view_ms{${tag}}`, "p(95)")),
        value(`failures{${tag}}`, "count"),
        value(`server_errors{${tag}}`, "count"),
      ]
        .map((cell, i) => String(cell).padStart(i ? 8 : 10))
        .join(""),
    ]
  }
  const title = ["page", "count", "p50 ms", "p95 ms", "failed", "5xx"]
    .map((cell, i) => cell.padStart(i ? 8 : 10))
    .join("")
  const lines = [title, ...kinds.flatMap((kind) => row(kind, `kind:${kind}`))]
  if (SCENE === "c") {
    lines.push("", title.replace("page", "step"))
    for (let i = 1; i <= steps; i += 1)
      lines.push(...row(`${i * stepRate}/s`, `step:${i}`))
  }
  const dropped = value("dropped_iterations", "count")
  if (dropped) lines.push(`views k6 could not start: ${dropped}`)
  return { stdout: `\n${lines.join("\n")}\n` }
}
