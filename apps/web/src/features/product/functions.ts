import { createServerFn } from "@tanstack/react-start"

import { productSlugSchema } from "./schemas"
import { readProductPage } from "./server"

export const getProduct = createServerFn({ method: "GET" })
  .validator(productSlugSchema)
  .handler(({ data }) => readProductPage(data))
