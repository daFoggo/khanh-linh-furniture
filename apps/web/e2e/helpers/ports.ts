const base = Number(process.env.E2E_PORT ?? "4173")

export const ports = {
  web: base,
  brokenWeb: base + 1,
  webWithoutSettings: base + 2,
  webWithoutDatabase: base + 3,
  webNotOpen: base + 4,
  webOnCutLine: base + 5,
  cutLine: base + 6,
  dashboard: base + 10,
  brokenDashboard: base + 11,
  dashboardWithoutDatabase: base + 13,
  dashboardNotOpen: base + 14,
}

export const notOpenLog = ".output/not-open.log"

export const originOf = (name: keyof typeof ports) =>
  `http://localhost:${ports[name]}`
