import { createServerFn } from "@tanstack/react-start"

import { suggestSchema } from "./schemas"
import { readSuggestions } from "./server"

export const getSuggestions = createServerFn({ method: "GET" })
  .validator(suggestSchema)
  .handler(({ data }) => readSuggestions(data.q))
