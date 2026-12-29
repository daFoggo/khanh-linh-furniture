import { mutationOptions, queryOptions } from "@tanstack/react-query"
import { getSignedInUser, signOut } from "@workspace/auth/functions"
import { loadForOther } from "@workspace/core/request/load-for-other"
import type { User } from "@workspace/db/user"

import { localizeHref } from "@/paraglide/runtime"

export const currentUserQuery = queryOptions({
  queryKey: ["auth", "user"],
  queryFn: async ({ client, queryKey }) => {
    const before = client.getQueryData<User>(queryKey)
    const user = await getSignedInUser()
    if (before && before.id !== user.id) {
      loadForOther()
      return before
    }
    return user
  },
  refetchOnWindowFocus: "always",
})

export const signOutMutation = mutationOptions({
  mutationFn: () => signOut(),
  onSuccess: () => {
    window.location.assign(localizeHref("/login"))
  },
})
