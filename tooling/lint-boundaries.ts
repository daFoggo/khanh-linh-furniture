type Layer =
  | "route"
  | "feature"
  | "featureFolder"
  | "featureSubfolder"
  | "shared"
type Role = "functions" | "server" | "queries"
type Path = { name: string; importNames?: string[]; message: string }
type Pattern = { regex: string; message: string }

const direction =
  "Imports go routes -> features -> components, lib. Combine features in a route."
const merging: Path = {
  name: "cn",
  message:
    'Import cn from "@workspace/ui/lib/utils": it knows our tokens, and this one drops text-title beside a color.',
}
const upward: Pattern = {
  regex: "^(@|\\.\\.(/\\.\\.)*)/(features|routes)(/|$)",
  message: direction,
}

const layers: Record<Layer, Pattern[]> = {
  route: [],
  feature: [upward, { regex: "^\\.\\./", message: direction }],
  featureFolder: [upward, { regex: "^\\.\\./\\.\\./", message: direction }],
  featureSubfolder: [upward, { regex: "^(\\.\\./){3}", message: direction }],
  shared: [upward],
}

export const uiImportRules = {
  "no-restricted-imports": [
    "error" as const,
    {
      paths: [merging],
      patterns: [
        {
          regex: "^@workspace/([^u]|u[^i]|ui[^/])",
          message:
            "packages/ui draws and knows no text, price, address or data. Take them as props, or put the component in packages/core.",
        },
      ],
    },
  ] satisfies [string, object],
}

export function importRules(layer: Layer, role?: Role) {
  const patterns: Pattern[] = [
    ...layers[layer],
    {
      regex: "^@base-ui/",
      message:
        "Use the component from @workspace/ui, or add one to packages/ui.",
    },
  ]
  const paths: Path[] = [
    merging,
    {
      name: "react",
      importNames: [
        "default",
        "useEffect",
        "useLayoutEffect",
        "useInsertionEffect",
      ],
      message:
        "Import what you need by name. Instead of an effect, load data in the route loader or a query, react to the user in the event handler, and compute the rest while rendering.",
    },
    ...["dialog", "sheet"].map((name) => ({
      name: `@workspace/ui/components/${name}`,
      message:
        "A form that creates or changes something opens in ResponsiveDrawer, a question with two answers in AlertDialog: docs/ui.md#open-something-over-the-page.",
    })),
    ...["zod", "zod/v4"].map((name) => ({
      name,
      message: 'Import from "zod/mini": it adds less client JS.',
    })),
    ...["timers", "timers/promises"].flatMap((name) =>
      [name, `node:${name}`].map((specifier) => ({
        name: specifier,
        message:
          "A timer hides an ordering problem. Wait for the event, promise or query state itself.",
      }))
    ),
    {
      name: "@tanstack/react-router",
      importNames: ["createLazyFileRoute", "createLazyRoute"],
      message: "Use createFileRoute: Start already splits route components.",
    },
  ]

  if (role !== "functions") {
    paths.push({
      name: "@tanstack/react-start",
      importNames: ["createServerFn"],
      message: "Define server functions in the feature's functions.ts.",
    })
  }
  if (role !== "queries") {
    paths.push({
      name: "@tanstack/react-query",
      importNames: ["queryOptions", "infiniteQueryOptions", "mutationOptions"],
      message: "Define query and mutation options in the feature's queries.ts.",
    })
  }
  if (role !== "server") {
    paths.push({
      name: "@tanstack/react-start/server",
      message: "Use request and cookie APIs in the feature's server.ts.",
    })
    if (role !== "functions") {
      patterns.push({
        regex: "^(\\.|@/).*[./]server$",
        message: "Call server code through the feature's functions.ts.",
      })
    }
  }

  return {
    "no-restricted-imports": ["error" as const, { paths, patterns }] satisfies [
      string,
      object,
    ],
  }
}
