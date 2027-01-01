import { globSync, readFileSync } from "node:fs"

import {
  canHaveModifiers,
  isArrayLiteralExpression,
  isCallExpression,
  isExportAssignment,
  isExportDeclaration,
  isExportKeyword,
  isIdentifier,
  isImportDeclaration,
  isNamedExports,
  isNamedImports,
  isNamespaceImport,
  isNoSubstitutionTemplateLiteral,
  isObjectLiteralExpression,
  isParenthesizedExpression,
  isPropertyAccessExpression,
  isPropertyAssignment,
  isShorthandPropertyAssignment,
  isSpreadAssignment,
  isStringLiteral,
  isVariableDeclaration,
  isVariableDeclarationList,
  isVariableStatement,
} from "typescript/ast"
import type {
  CallExpression,
  Expression,
  Node,
  ObjectLiteralElementLike,
  ObjectLiteralExpression,
  PropertyName,
  SourceFile,
  VariableDeclaration,
} from "typescript/ast"
import { API } from "typescript/sync"
import { afterAll, expect, test } from "vite-plus/test"

const openFunctions: Record<string, string> = {
  "apps/dashboard/src/features/sidebar/functions.ts:getSidebarOpen":
    "reads a setting of this browser",
  "apps/web/src/features/articles/functions.ts:getArticle":
    "visitors read an article; a draft or a hidden one is not found",
  "apps/web/src/features/articles/functions.ts:getArticles":
    "visitors look at the list of articles on show",
  "apps/web/src/features/auth/functions.ts:signIn": "the sign-in itself",
  "apps/web/src/features/cart/functions.ts:getCartProducts":
    "visitors read live prices and stock for items in their cart",
  "apps/web/src/features/catalogue/functions.ts:getProducts":
    "visitors look at the goods on show",
  "apps/web/src/features/saved/functions.ts:getSavedProducts":
    "visitors see the goods they saved",
  "apps/web/src/features/search/functions.ts:getSuggestions":
    "visitors search the goods on show",
  "apps/web/src/features/product/functions.ts:getProduct":
    "the page of a product is open to every visitor",
  "apps/web/src/features/help/functions.ts:getHelp":
    "visitors read how the shop delivers and where it is",
  "apps/web/src/features/home/functions.ts:getHome":
    "visitors open the home page",
  "apps/web/src/features/rooms/functions.ts:getRoom":
    "visitors open a room; a hidden one is not found",
  "apps/web/src/features/shell/functions.ts:getShell":
    "visitors see the header and the footer",
  "packages/auth/src/functions.ts:getCurrentUser":
    "tells a guest that nobody is signed in",
  "packages/auth/src/functions.ts:getSignedInUser":
    "sends a guest to the sign-in by itself",
  "packages/auth/src/functions.ts:signOut":
    "must work after the session has ended",
}

const openRoutes: Record<string, string> = {
  "apps/dashboard/src/routes/api/browser-errors.ts:/api/browser-errors":
    "guests report errors too, and it limits itself",
  "apps/dashboard/src/routes/api/health.ts:/api/health":
    "the container asks it",
  "apps/web/src/routes/anh.$file.ts:/anh/$file":
    "visitors view resized product photos",
  "apps/web/src/routes/anh.chia-se.$kind.$file.ts:/anh/chia-se/$kind/$file":
    "apps and crawlers fetch the image of a shared link, and it draws one at a time",
  "apps/web/src/routes/api/browser-errors.ts:/api/browser-errors":
    "guests report errors too, and it limits itself",
  "apps/web/src/routes/api/health.ts:/api/health": "the container asks it",
  "apps/web/src/routes/api/visit.ts:/api/visit":
    "visitors are counted without signing in, and it limits itself",
  "apps/web/src/routes/robots[.]txt.ts:/robots.txt": "search engines read it",
  "apps/web/src/routes/sitemap[.]xml.ts:/sitemap.xml": "search engines read it",
}

const api = new API()
afterAll(() => {
  api.close()
})

const unwrap = (expression: Expression): Expression =>
  isParenthesizedExpression(expression)
    ? unwrap(expression.expression)
    : expression

const stringText = (expression: Expression) => {
  const inner = unwrap(expression)
  return isStringLiteral(inner) || isNoSubstitutionTemplateLiteral(inner)
    ? inner.text
    : undefined
}

const propertyName = (name: PropertyName) =>
  isIdentifier(name) || isStringLiteral(name) ? name.text : undefined

const propertyOf = (
  object: ObjectLiteralExpression,
  target: string
): ObjectLiteralElementLike | undefined =>
  object.properties.find((prop) => {
    if (isPropertyAssignment(prop) || isShorthandPropertyAssignment(prop)) {
      return propertyName(prop.name) === target
    }
    return false
  })

function hasGuard(
  expression: Expression,
  guards: Set<string>,
  guardOriginals: Set<string>
) {
  const inner = unwrap(expression)
  if (!isArrayLiteralExpression(inner)) return false
  return inner.elements.some((element) => {
    const item = unwrap(element)
    if (isIdentifier(item)) return guards.has(item.text)
    if (isPropertyAccessExpression(item)) {
      return guardOriginals.has(item.name.text)
    }
    return false
  })
}

function visit(node: Node, enter: (node: Node) => void) {
  enter(node)
  node.forEachChild((child) => {
    visit(child, enter)
  })
}

type Bindings = {
  serverFnIds: Set<string>
  serverFnNamespaces: Set<string>
  fileRouteIds: Set<string>
  fileRouteNamespaces: Set<string>
  fnGuards: Set<string>
  routeGuards: Set<string>
  builders: Map<string, boolean>
  routeFactories: Map<string, string>
  exportedNames: Set<string>
}

const isFactory = (
  expression: Expression,
  ids: Set<string>,
  namespaces: Set<string>,
  original: string
) => {
  const inner = unwrap(expression)
  if (isIdentifier(inner)) return ids.has(inner.text)
  if (isPropertyAccessExpression(inner) && isIdentifier(inner.expression)) {
    return namespaces.has(inner.expression.text) && inner.name.text === original
  }
  return false
}

const fnOriginals = new Set(["requireStaff", "requireOwner"])
const routeOriginals = new Set(["staffRoute", "ownerRoute"])

function inspectChain(
  call: CallExpression,
  bindings: Bindings
): { isServerFn: boolean; isGuarded: boolean; hasHandler: boolean } {
  const calls: CallExpression[] = []
  let current: Expression = call
  while (isCallExpression(unwrap(current))) {
    const nextCall = unwrap(current)
    if (!isCallExpression(nextCall)) break
    calls.push(nextCall)
    const callee = unwrap(nextCall.expression)
    if (isPropertyAccessExpression(callee)) {
      current = callee.expression
    } else {
      break
    }
  }
  const oldest = calls.at(-1)
  if (!oldest) return { isServerFn: false, isGuarded: false, hasHandler: false }

  let baseGuarded = false
  let isServerFn = isFactory(
    oldest.expression,
    bindings.serverFnIds,
    bindings.serverFnNamespaces,
    "createServerFn"
  )
  if (!isServerFn) {
    const root = unwrap(current)
    if (isIdentifier(root) && bindings.builders.has(root.text)) {
      isServerFn = true
      baseGuarded = bindings.builders.get(root.text) ?? false
    }
  }
  if (!isServerFn) {
    return { isServerFn: false, isGuarded: false, hasHandler: false }
  }

  let isGuarded = baseGuarded
  let hasHandler = false
  for (let index = calls.length - 1; index >= 0; index -= 1) {
    const step = calls[index]
    if (!step) continue
    const callee = unwrap(step.expression)
    if (!isPropertyAccessExpression(callee)) continue
    const method = callee.name.text
    if (method === "handler") {
      hasHandler = true
      break
    }
    if (method === "middleware") {
      const [arg] = step.arguments
      if (arg && hasGuard(arg, bindings.fnGuards, fnOriginals)) {
        isGuarded = true
      }
    }
  }
  return { isServerFn: true, isGuarded, hasHandler }
}

function isExportedVariable(
  declaration: VariableDeclaration,
  exportedNames: Set<string>
) {
  if (
    isIdentifier(declaration.name) &&
    exportedNames.has(declaration.name.text)
  ) {
    return true
  }
  const list = declaration.parent
  if (!list || !isVariableDeclarationList(list)) return false
  const statement = list.parent
  if (!statement || !isVariableStatement(statement)) return false
  return (
    canHaveModifiers(statement) &&
    (statement.modifiers?.some(isExportKeyword) ?? false)
  )
}

function collectBindings(sourceFile: SourceFile): Bindings {
  const bindings: Bindings = {
    serverFnIds: new Set(["createServerFn"]),
    serverFnNamespaces: new Set(),
    fileRouteIds: new Set(["createFileRoute"]),
    fileRouteNamespaces: new Set(),
    fnGuards: new Set(fnOriginals),
    routeGuards: new Set(routeOriginals),
    builders: new Map(),
    routeFactories: new Map(),
    exportedNames: new Set(),
  }

  visit(sourceFile, (node) => {
    if (
      isExportDeclaration(node) &&
      node.exportClause &&
      isNamedExports(node.exportClause)
    ) {
      for (const element of node.exportClause.elements) {
        bindings.exportedNames.add(
          element.propertyName?.text ?? element.name.text
        )
      }
    }
    if (isExportAssignment(node) && isIdentifier(node.expression)) {
      bindings.exportedNames.add(node.expression.text)
    }
    if (isImportDeclaration(node)) {
      const clause = node.importClause?.namedBindings
      const from = stringText(node.moduleSpecifier)
      if (clause && isNamespaceImport(clause)) {
        if (from === "@tanstack/react-start") {
          bindings.serverFnNamespaces.add(clause.name.text)
        }
        if (from === "@tanstack/react-router") {
          bindings.fileRouteNamespaces.add(clause.name.text)
        }
      }
      if (clause && isNamedImports(clause)) {
        for (const element of clause.elements) {
          const imported = element.propertyName?.text ?? element.name.text
          const local = element.name.text
          if (imported === "createServerFn") bindings.serverFnIds.add(local)
          if (imported === "createFileRoute") bindings.fileRouteIds.add(local)
          if (fnOriginals.has(imported)) bindings.fnGuards.add(local)
          if (routeOriginals.has(imported)) bindings.routeGuards.add(local)
        }
      }
    }
    if (
      isVariableDeclaration(node) &&
      isIdentifier(node.name) &&
      node.initializer
    ) {
      const init = unwrap(node.initializer)
      if (
        isFactory(
          init,
          bindings.serverFnIds,
          bindings.serverFnNamespaces,
          "createServerFn"
        )
      ) {
        bindings.serverFnIds.add(node.name.text)
      } else if (
        isFactory(
          init,
          bindings.fileRouteIds,
          bindings.fileRouteNamespaces,
          "createFileRoute"
        )
      ) {
        bindings.fileRouteIds.add(node.name.text)
      } else if (isCallExpression(init)) {
        const chain = inspectChain(init, bindings)
        if (chain.isServerFn && !chain.hasHandler) {
          bindings.builders.set(node.name.text, chain.isGuarded)
        } else if (
          isFactory(
            init.expression,
            bindings.fileRouteIds,
            bindings.fileRouteNamespaces,
            "createFileRoute"
          )
        ) {
          const [pathArg] = init.arguments
          const path =
            (pathArg && stringText(pathArg)) ??
            (pathArg ? pathArg.getText(sourceFile) : "<unknown>")
          bindings.routeFactories.set(node.name.text, path)
        }
      }
    }
  })

  return bindings
}

const isChainedParent = (node: Node) => {
  const parent = node.parent
  return (
    parent !== undefined &&
    isPropertyAccessExpression(parent) &&
    parent.expression === node &&
    parent.parent !== undefined &&
    isCallExpression(parent.parent)
  )
}

function bindingName(node: Node, sourceFile: SourceFile) {
  let current: Node | undefined = node.parent
  while (current && isParenthesizedExpression(current)) current = current.parent
  if (current && isVariableDeclaration(current) && isIdentifier(current.name)) {
    return current.name.text
  }
  if (current && isExportAssignment(current)) return "default"
  return node.getText(sourceFile)
}

function inspectRouteOptions(
  path: string,
  optionsArg: Expression | undefined,
  bindings: Bindings
): { path: string; isGuarded: boolean } | undefined {
  if (!optionsArg) return { path, isGuarded: false }
  const options = unwrap(optionsArg)
  if (!isObjectLiteralExpression(options)) return { path, isGuarded: false }
  const serverProp = propertyOf(options, "server")
  if (!serverProp) {
    return options.properties.some(isSpreadAssignment)
      ? { path, isGuarded: false }
      : undefined
  }
  if (!isPropertyAssignment(serverProp)) return { path, isGuarded: false }
  const serverObj = unwrap(serverProp.initializer)
  if (!isObjectLiteralExpression(serverObj)) return { path, isGuarded: false }
  if (serverObj.properties.some(isSpreadAssignment)) {
    return { path, isGuarded: false }
  }
  if (!propertyOf(serverObj, "handlers")) {
    return serverObj.properties.some(
      (prop) =>
        !isPropertyAssignment(prop) && !isShorthandPropertyAssignment(prop)
    )
      ? { path, isGuarded: false }
      : undefined
  }
  const middlewareProp = propertyOf(serverObj, "middleware")
  const isGuarded =
    middlewareProp !== undefined &&
    isPropertyAssignment(middlewareProp) &&
    hasGuard(middlewareProp.initializer, bindings.routeGuards, routeOriginals)
  return { path, isGuarded }
}

function isLocalBuilderDeclaration(node: Node, bindings: Bindings) {
  let current: Node | undefined = node.parent
  while (current && isParenthesizedExpression(current)) current = current.parent
  return (
    current !== undefined &&
    isVariableDeclaration(current) &&
    isIdentifier(current.name) &&
    !isExportedVariable(current, bindings.exportedNames)
  )
}

function parseSource(file: string, source: string) {
  const retained = api.createSourceFile(file, source)
  try {
    const { sourceFile } = retained
    const bindings = collectBindings(sourceFile)
    const functions: { name: string; isGuarded: boolean }[] = []
    const routes: { path: string; isGuarded: boolean }[] = []

    visit(sourceFile, (node) => {
      if (
        isVariableDeclaration(node) &&
        isIdentifier(node.name) &&
        node.initializer &&
        isExportedVariable(node, bindings.exportedNames)
      ) {
        const init = unwrap(node.initializer)
        if (
          isFactory(
            init,
            bindings.serverFnIds,
            bindings.serverFnNamespaces,
            "createServerFn"
          )
        ) {
          functions.push({ name: node.name.text, isGuarded: false })
        }
      }
      if (!isCallExpression(node)) return
      if (!isChainedParent(node)) {
        const chain = inspectChain(node, bindings)
        if (
          chain.isServerFn &&
          (chain.hasHandler || !isLocalBuilderDeclaration(node, bindings))
        ) {
          functions.push({
            name: bindingName(node, sourceFile),
            isGuarded: chain.isGuarded,
          })
        }
      }

      const callee = unwrap(node.expression)
      if (isIdentifier(callee) && bindings.routeFactories.has(callee.text)) {
        const path = bindings.routeFactories.get(callee.text) ?? callee.text
        const found = inspectRouteOptions(path, node.arguments[0], bindings)
        if (found) routes.push(found)
        return
      }
      if (!isCallExpression(callee)) return
      if (
        !isFactory(
          callee.expression,
          bindings.fileRouteIds,
          bindings.fileRouteNamespaces,
          "createFileRoute"
        )
      ) {
        return
      }
      const [pathArg] = callee.arguments
      const path =
        (pathArg && stringText(pathArg)) ??
        (pathArg ? pathArg.getText(sourceFile) : "<unknown>")
      const found = inspectRouteOptions(path, node.arguments[0], bindings)
      if (found) routes.push(found)
    })

    return { functions, routes }
  } finally {
    retained.dispose()
  }
}

const functionsIn = (source: string, file = "test.ts") =>
  parseSource(file, source).functions
const routesIn = (source: string, file = "test.ts") =>
  parseSource(file, source).routes

const slashes = (path: string) => path.replaceAll("\\", "/")

const parsed = globSync("{apps,packages}/*/src/**/*.{ts,tsx}", {
  exclude: ["**/__tests__/**"],
})
  .map(slashes)
  .map((file) => {
    const result = parseSource(file, readFileSync(file, "utf8"))
    return { file, functions: result.functions, routes: result.routes }
  })

test("every server function has a guard, or a reason above to be open", () => {
  expect(
    parsed
      .flatMap(({ file, functions }) =>
        functions
          .filter(({ isGuarded }) => !isGuarded)
          .map(({ name }) => `${file}:${name}`)
      )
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
  const open = parsed.flatMap(({ file, routes }) =>
    routes
      .filter(({ isGuarded }) => !isGuarded)
      .map(({ path }) => `${file}:${path}`)
  )
  expect(open.toSorted()).toEqual(Object.keys(openRoutes).toSorted())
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

test("catches generics, aliases, single quotes, comments, and key order", () => {
  const source = `
import { createServerFn as makeFn } from "@tanstack/react-start"
import * as start from "@tanstack/react-start"
import { createFileRoute as makeRoute } from "@tanstack/react-router"

export const generic = createServerFn<{ id: number }>({ method: "POST" }).handler(() => 1)
export const aliased = makeFn({ method: "GET" }).handler(() => 1)
export const namespaced = start.createServerFn({ method: "GET" }).handler(() => 1)
const localFn = createServerFn
export const viaVar = localFn({ method: "POST" }).handler(() => 1)
const base = createServerFn({ method: "POST" })
export const viaBase = base.handler(() => 1)
export const inComment = createServerFn({ method: "POST" })
  // why: .middleware([requireOwner]) https://example.test
  .handler(() => 1)
export const Route = makeRoute('/api/secret')({
  server: { handlers: { POST: leak } },
})
export const Reversed = createFileRoute("/api/ok")({
  server: { handlers: { POST: ok }, middleware: [staffRoute] },
})
`
  expect(functionsIn(source)).toEqual([
    { name: "generic", isGuarded: false },
    { name: "aliased", isGuarded: false },
    { name: "namespaced", isGuarded: false },
    { name: "viaVar", isGuarded: false },
    { name: "viaBase", isGuarded: false },
    { name: "inComment", isGuarded: false },
  ])
  expect(routesIn(source)).toEqual([
    { path: "/api/secret", isGuarded: false },
    { path: "/api/ok", isGuarded: true },
  ])
})

test("unknown shapes count as unguarded and name the file and symbol", () => {
  const source = `
import { createServerFn } from "@tanstack/react-start"
import { createFileRoute } from "@tanstack/react-router"
import { requireStaff } from "@workspace/auth/session"

const opts = { server: { handlers: { POST: leak } } }
const server = { handlers: { POST: leak } }
const serverCfg = { handlers: { POST: leak } }

export const RouteConstOpts = createFileRoute("/api/const-opts")(opts)
export const RouteShorthand = createFileRoute("/api/shorthand")({ server })
export const RouteConstServer = createFileRoute("/api/const-server")({
  server: serverCfg,
})
export const RouteSpreadOpts = createFileRoute("/api/spread-opts")({
  ...opts,
})
export const RouteSpreadServer = createFileRoute("/api/spread-server")({
  server: { ...serverCfg },
})
const splitRoute = createFileRoute("/api/split")
export const RouteSplit = splitRoute(opts)

export const openBuilder = createServerFn({ method: "POST" })
export const guardedBuilder = createServerFn({ method: "POST" }).middleware([
  requireStaff,
])
export const openFactory = createServerFn
const held = createServerFn({ method: "POST" })
export { held }
export default createServerFn({ method: "POST" })
`
  expect(routesIn(source, "apps/dashboard/src/routes/weird.ts")).toEqual([
    { path: "/api/const-opts", isGuarded: false },
    { path: "/api/shorthand", isGuarded: false },
    { path: "/api/const-server", isGuarded: false },
    { path: "/api/spread-opts", isGuarded: false },
    { path: "/api/spread-server", isGuarded: false },
    { path: "/api/split", isGuarded: false },
  ])
  expect(functionsIn(source, "apps/dashboard/src/features/weird.ts")).toEqual([
    { name: "openBuilder", isGuarded: false },
    { name: "guardedBuilder", isGuarded: true },
    { name: "openFactory", isGuarded: false },
    { name: "held", isGuarded: false },
    { name: "default", isGuarded: false },
  ])
})

test("a builder exported by name as the default counts as unguarded", () => {
  const source = `
import { createServerFn } from "@tanstack/react-start"

const held = createServerFn({ method: "POST" })
export default held
`
  expect(functionsIn(source, "apps/dashboard/src/features/weird.ts")).toEqual([
    { name: "held", isGuarded: false },
  ])
})
