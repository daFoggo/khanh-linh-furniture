import type { AnyRouter } from "@tanstack/router-core"
import type { VisitKind } from "@workspace/db/visit"

let firstOfLoad: object | undefined

export function countVisit(
  kind: VisitKind,
  path = location.pathname,
  products?: string
) {
  if (navigator.webdriver || !("sendBeacon" in navigator)) return
  // why: Chrome may open a page before the visitor asks for it, https://developer.mozilla.org/en-US/docs/Web/API/Document/prerendering
  if ("prerendering" in document && document.prerendering) {
    document.addEventListener(
      "prerenderingchange",
      () => countVisit(kind, path, products),
      { once: true }
    )
    return
  }
  navigator.sendBeacon(
    "/api/visit",
    JSON.stringify({ kind, path, products, ...firstOfLoad })
  )
  firstOfLoad = undefined
}

function countZalo({ button, target }: MouseEvent) {
  const link =
    button < 2 &&
    target instanceof Element &&
    target.closest<HTMLElement>('a[href^="https://zalo.me/"]')
  if (link) countVisit("zalo", undefined, link.dataset["products"])
}

export function watchVisits(router: AnyRouter) {
  const query = new URLSearchParams(location.search)
  firstOfLoad = {
    source: document.referrer.split("/")[2],
    utmSource: query.get("utm_source"),
    utmCampaign: query.get("utm_campaign"),
  }
  let shown = ""
  router.subscribe("onRendered", () => {
    if (shown === location.pathname) return
    shown = location.pathname
    countVisit("view")
  })
  document.addEventListener("click", countZalo)
  document.addEventListener("auxclick", countZalo)
}
