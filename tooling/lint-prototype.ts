import { definePlugin, defineRule } from "vite-plus/lint/plugins"

const PROTOTYPE = /(?:^|\/)prototype\//

export const noImport = defineRule({
  meta: {
    type: "problem",
    messages: {
      picture:
        "prototype/ is a picture to look at. Build the part from the components in packages/ui: docs/ui.md. Only packages/db/scripts reads its sample data.",
    },
  },
  create({ report }) {
    const check = (source: {
      type: string
      value?: unknown
      range: [number, number]
    }) => {
      if (typeof source.value === "string" && PROTOTYPE.test(source.value))
        report({ node: source, messageId: "picture" })
    }
    return {
      ImportDeclaration: ({ source }) => check(source),
      ImportExpression: ({ source }) => check(source),
      ExportAllDeclaration: ({ source }) => check(source),
      ExportNamedDeclaration({ source }) {
        if (source) check(source)
      },
    }
  },
})

export default definePlugin({
  meta: { name: "prototype" },
  rules: { "no-import": noImport },
})
