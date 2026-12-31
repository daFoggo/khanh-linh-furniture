const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value)

export const roomSchema: {
  "~standard": {
    version: 1
    vendor: string
    validate: (
      value: unknown
    ) =>
      | { value: { slug?: string } }
      | { issues: readonly { message: string; path?: readonly string[] }[] }
    types?: { input: { slug?: string }; output: { slug?: string } }
  }
} = {
  "~standard": {
    version: 1,
    vendor: "app",
    validate: (value: unknown) => {
      if (!isRecord(value))
        return { issues: [{ message: "Expected an object" }] }
      const { slug } = value
      if (slug !== undefined && typeof slug !== "string")
        return { issues: [{ message: "Expected a string", path: ["slug"] }] }
      return { value: slug === undefined ? {} : { slug } }
    },
  },
}
