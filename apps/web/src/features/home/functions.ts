import { createServerFn } from "@tanstack/react-start"

import { readHome } from "./server"

export const getHome = createServerFn({ method: "GET" }).handler(() =>
  readHome()
)
