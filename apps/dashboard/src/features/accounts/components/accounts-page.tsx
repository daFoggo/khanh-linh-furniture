import { IconDots, IconPlus } from "@tabler/icons-react"
import { useSuspenseQuery } from "@tanstack/react-query"
import { useHydrated } from "@tanstack/react-router"
import { PageHeading } from "@workspace/core/components/page-heading"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { Card, CardContent } from "@workspace/ui/components/card"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"
import { Page } from "@workspace/ui/components/page"
import { EmailText } from "@workspace/ui/components/plain-text"
import { Status } from "@workspace/ui/components/status"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableNote,
  TableRow,
  TableRowButton,
} from "@workspace/ui/components/table"
import { VisuallyHidden } from "@workspace/ui/components/visually-hidden"
import { useState } from "react"

import { roleName } from "@/lib/role-name"
import { m } from "@/paraglide/messages"
import { accountsQuery } from "../queries"
import type { Account } from "../schemas"
import {
  EditAccountDialog,
  LockAccountDialog,
  NewAccountDialog,
  ResetPasswordDialog,
} from "./account-forms"

type Action = "edit" | "password" | "lock"
type Work = "new" | { action: Action; account: Account } | null

export function AccountsPage({ ownId }: { ownId: number }) {
  const { data: accounts } = useSuspenseQuery(accountsQuery)
  const [work, setWork] = useState<Work>(null)
  const hydrated = useHydrated()

  return (
    <Page>
      <PageHeading title={m.accounts_title()} lead={m.accounts_lead()}>
        <Button
          disabled={!hydrated}
          onClick={() => {
            setWork("new")
          }}
        >
          <IconPlus aria-hidden="true" data-icon="inline-start" />
          {m.accounts_add()}
        </Button>
      </PageHeading>
      <Card>
        <CardContent>
          <Table aria-label={m.accounts_title()}>
            <TableHeader>
              <TableRow>
                <TableHead className="max-md:sr-only">
                  {m.accounts_name()}
                </TableHead>
                <TableHead className="max-md:hidden">
                  {m.accounts_role()}
                </TableHead>
                <TableHead className="max-md:hidden">
                  {m.accounts_status()}
                </TableHead>
                <TableHead className="max-md:sr-only">
                  <VisuallyHidden>{m.accounts_edit()}</VisuallyHidden>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {accounts.map((account) => (
                <AccountRow
                  key={account.id}
                  account={account}
                  isOwn={account.id === ownId}
                  onAction={(action) => {
                    setWork({ action, account })
                  }}
                />
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      <AccountWork
        work={work}
        ownId={ownId}
        onClose={() => {
          setWork(null)
        }}
      />
    </Page>
  )
}

function AccountRow({
  account,
  isOwn,
  onAction,
}: {
  account: Account
  isOwn: boolean
  onAction: (action: Action) => void
}) {
  const { name, email, role, isLocked } = account
  const hydrated = useHydrated()
  const status = (
    <Status variant={isLocked ? "locked" : "on"}>
      {isLocked ? m.accounts_locked() : m.accounts_open()}
    </Status>
  )

  return (
    <TableRow>
      <TableHead scope="row" wrap>
        <div className="flex flex-wrap items-center gap-2">
          <TableRowButton
            aria-haspopup="dialog"
            disabled={!hydrated}
            onClick={() => {
              onAction("edit")
            }}
          >
            {name}
          </TableRowButton>
          {isOwn && <Badge variant="secondary">{m.accounts_you()}</Badge>}
        </div>
        <TableNote className="relative w-fit">
          <EmailText>{email}</EmailText>
        </TableNote>
        <TableNote className="flex flex-wrap gap-x-4 md:hidden">
          {roleName(role)}
          {status}
        </TableNote>
      </TableHead>
      <TableCell className="max-md:hidden">{roleName(role)}</TableCell>
      <TableCell className="max-md:hidden">{status}</TableCell>
      <TableCell>
        <div className="flex justify-end">
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={m.accounts_menu({ name })}
                  disabled={!hydrated}
                />
              }
            >
              <IconDots aria-hidden="true" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-48">
              <DropdownMenuItem
                onClick={() => {
                  onAction("edit")
                }}
              >
                {m.accounts_edit()}
              </DropdownMenuItem>
              {!isOwn && (
                <>
                  <DropdownMenuItem
                    onClick={() => {
                      onAction("password")
                    }}
                  >
                    {m.accounts_reset()}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => {
                      onAction("lock")
                    }}
                  >
                    {isLocked ? m.accounts_unlock() : m.accounts_lock()}
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </TableCell>
    </TableRow>
  )
}

function AccountWork({
  work,
  ownId,
  onClose,
}: {
  work: Work
  ownId: number
  onClose: () => void
}) {
  if (!work) return null
  if (work === "new") return <NewAccountDialog onClose={onClose} />
  const { action, account } = work
  if (action === "password") {
    return <ResetPasswordDialog account={account} onClose={onClose} />
  }
  if (action === "lock") {
    return <LockAccountDialog account={account} onClose={onClose} />
  }
  return (
    <EditAccountDialog
      account={account}
      isOwn={account.id === ownId}
      onClose={onClose}
    />
  )
}
