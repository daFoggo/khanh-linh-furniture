import { mutationOptions, queryOptions } from "@tanstack/react-query"
import { getCurrentUser, signOut } from "@workspace/auth/functions"
import type { z } from "zod/mini"

import { localizeHref } from "@/paraglide/runtime"
import { signIn } from "./functions"
import type { signInSchema } from "./schemas"

export const currentUserQuery = queryOptions({
  queryKey: ["auth", "user"],
  queryFn: () => getCurrentUser(),
  refetchOnWindowFocus: "always",
})

export const signInMutation = (returnTo: string) =>
  mutationOptions({
    mutationFn: (data: z.input<typeof signInSchema>) => signIn({ data }),
    onSuccess: (result) => {
      if (result === "done") window.location.replace(returnTo)
    },
  })

export const signOutMutation = mutationOptions({
  mutationFn: () => signOut(),
  onSuccess: () => {
    window.location.assign(localizeHref("/login"))
  },
})
