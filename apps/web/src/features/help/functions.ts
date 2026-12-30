import { createServerFn } from "@tanstack/react-start"

import { readHelp } from "./server"

export const getHelp = createServerFn({ method: "GET" }).handler(() =>
  readHelp()
)
