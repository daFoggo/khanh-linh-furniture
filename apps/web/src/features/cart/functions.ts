import { createServerFn } from "@tanstack/react-start"

import { cartIdsSchema } from "./schemas"
import { readCartProducts } from "./server"

export const getCartProducts = createServerFn({ method: "GET" })
  .validator(cartIdsSchema)
  .handler(({ data }) => readCartProducts(data.ids))
