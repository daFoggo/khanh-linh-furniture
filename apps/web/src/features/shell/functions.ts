import { createServerFn } from "@tanstack/react-start"

import { readShell } from "./server"

export const getShell = createServerFn({ method: "GET" }).handler(() =>
  readShell()
)
