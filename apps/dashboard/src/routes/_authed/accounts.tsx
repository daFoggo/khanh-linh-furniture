import { useSuspenseQuery } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"

import { AccountsPage } from "@/features/accounts/components/accounts-page"
import { accountsQuery } from "@/features/accounts/queries"
import { currentUserQuery } from "@/features/auth/queries"
import { m } from "@/paraglide/messages"

export const Route = createFileRoute("/_authed/accounts")({
  loader: async ({ context }) => {
    await context.queryClient.query(accountsQuery)
  },
  head: () => ({ meta: [{ title: m.accounts_title() }] }),
  component: Accounts,
})

function Accounts() {
  const { data: user } = useSuspenseQuery(currentUserQuery)
  return <AccountsPage ownId={user.id} />
}
