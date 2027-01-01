const base = Number(process.env.E2E_PORT ?? "4173")

export const ports = {
  web: base,
  brokenWeb: base + 1,
  webWithoutSettings: base + 2,
  webWithoutDatabase: base + 3,
  webNotOpen: base + 4,
  webOnCutLine: base + 5,
  cutLine: base + 6,
  homeShop: base + 7,
  roomsShop: base + 8,
  helpShop: base + 9,
  dashboard: base + 10,
  brokenDashboard: base + 11,
  articlesShop: base + 12,
  dashboardWithoutDatabase: base + 13,
  dashboardNotOpen: base + 14,
  fakeCutout: base + 15,
  sellerShop: base + 16,
  // why: 4190 is a port that browsers and fetch refuse, https://fetch.spec.whatwg.org/#port-blocking
  visitsShop: base + 18,
}

export const notOpenLog = ".output/not-open.log"

export const originOf = (name: keyof typeof ports) =>
  `http://localhost:${ports[name]}`
