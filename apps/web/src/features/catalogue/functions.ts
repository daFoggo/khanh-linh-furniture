import { createServerFn } from "@tanstack/react-start"

import { productsInputSchema } from "./schemas"
import { readProducts } from "./server"

export const getProducts = createServerFn({ method: "GET" })
  .validator(productsInputSchema)
  .handler(({ data }) => readProducts(data))
