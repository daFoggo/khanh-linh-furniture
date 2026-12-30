import { createServerFn } from "@tanstack/react-start"

import { savedIdsSchema } from "./schemas"
import { readSavedProducts } from "./server"

export const getSavedProducts = createServerFn({ method: "GET" })
  .validator(savedIdsSchema)
  .handler(({ data }) => readSavedProducts(data.ids))
