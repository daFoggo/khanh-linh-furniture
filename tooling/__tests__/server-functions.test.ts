import { globSync, readFileSync } from "node:fs"

import { expect, test } from "vite-plus/test"

const openFunctions: Record<string, string> = {
  getCurrentUser: "tells a guest that nobody is signed in",
  getSidebarOpen: "reads a setting of this browser",
  getSignedInUser: "sends a guest to the sign-in by itself",
  getTheme: "reads a setting of this browser",
  saveTheme: "writes a setting of this browser",
  signIn: "the sign-in itself",
  signOut: "must work after the session has ended",
}

const openRoutes: Record<string, string> = {
  "/api/browser-errors": "guests report errors too, and it limits itself",
  "/api/health": "the container asks it",
  "/robots.txt": "search engines read it",
  "/sitemap.xml": "search engines read it",
}

const guard = /\.middleware\(\[[^\]]*\b(requireStaff|requireOwner)\b[^\]]*\]\)/

function functionsIn(source: string) {
  return source
    .split(/^(?=.*\bcreateServerFn\()/m)
    .slice(1)
    .map((code) => ({
      name: /\bconst (\w+) = createServerFn\(/.exec(code)?.[1] ?? code,
      isGuarded: guard.test(code.split(".handler(")[0] ?? ""),
    }))
}

const guardedRoute =
  /\bserver: \{\s*middleware: \[[^\]]*\b(staffRoute|ownerRoute)\b[^\]]*\]/

function routesIn(source: string) {
  const path = /\bcreateFileRoute\("([^"]+)"\)/.exec(source)?.[1]
  return path !== undefined && /\bhandlers\b/.test(source)
    ? [{ path, isGuarded: guardedRoute.test(source) }]
    : []
}

const sources = globSync("{apps,packages}/*/src/**/*.{ts,tsx}", {
  exclude: ["**/__tests__/**"],
}).map((file) => readFileSync(file, "utf8"))
const all = sources.flatMap(functionsIn)

test("every server function has a guard, or a reason above to be open", () => {
  expect(
    all
      .filter(({ isGuarded }) => !isGuarded)
      .map(({ name }) => name)
      .toSorted()
  ).toEqual(Object.keys(openFunctions).toSorted())
})

test("a guard counts only on the function that has it", () => {
  const source = `
export const a = createServerFn({ method: "GET" }).handler(() => read())
export const b = createServerFn({ method: "GET" })
  .middleware([requireOwner])
  .handler(() => read())
export const c = createServerFn({ method: "GET" })
  .middleware([optionalUser])
  .handler(() => requireStaff)
`
  expect(functionsIn(source)).toEqual([
    { name: "a", isGuarded: false },
    { name: "b", isGuarded: true },
    { name: "c", isGuarded: false },
  ])
})

test("every server route has a guard, or a reason above to be open", () => {
  const open = sources
    .flatMap(routesIn)
    .filter(({ isGuarded }) => !isGuarded)
    .map(({ path }) => path)
  expect([...new Set(open)].toSorted()).toEqual(
    Object.keys(openRoutes).toSorted()
  )
})

const route = (server: string) =>
  `export const Route = createFileRoute("/a")({ server: { ${server} } })`

test("a route counts as guarded only with the guard on all its handlers", () => {
  const guarded = "middleware: [staffRoute], handlers: { POST: save }"
  expect(routesIn(route(guarded))).toEqual([{ path: "/a", isGuarded: true }])
  for (const server of [
    "handlers: { POST: save }",
    "middleware: [requestLog], handlers: { POST: save }",
    "handlers: { POST: { middleware: [staffRoute], handler: save } }",
  ])
    expect(routesIn(route(server))).toEqual([{ path: "/a", isGuarded: false }])
  expect(routesIn(`createFileRoute("/b")({ component: Page })`)).toEqual([])
})
