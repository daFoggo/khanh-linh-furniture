import type { QueryClient } from "@tanstack/react-query"
import { isRedirect } from "@tanstack/react-router"

export const readAgain = (client: QueryClient, error: unknown) =>
  isRedirect(error) ? undefined : client.invalidateQueries()
