import { IconChevronLeft, IconInfoCircle } from "@tabler/icons-react"
import { Link } from "@tanstack/react-router"
import { PageHeading } from "@workspace/core/components/page-heading"
import { Alert, AlertDescription } from "@workspace/ui/components/alert"
import { ButtonLink } from "@workspace/ui/components/button"
import { Card, CardContent } from "@workspace/ui/components/card"
import { FieldGroup } from "@workspace/ui/components/field"
import { Page } from "@workspace/ui/components/page"

import { env } from "@/env"
import { m } from "@/paraglide/messages"
import { PasswordForm } from "./password-form"

export function LoginPage({
  returnTo,
  error,
}: {
  returnTo: string
  error: "ended" | undefined
}) {
  return (
    <Page size="md">
      <ButtonLink
        variant="ghost"
        size="sm"
        className="-mb-2 ml-1 self-start md:-mb-4 md:ml-3"
        render={<Link to="/" />}
      >
        <IconChevronLeft aria-hidden="true" data-icon="inline-start" />
        {m.home_link()}
      </ButtonLink>
      <Card>
        <CardContent className="flex flex-col gap-6">
          <PageHeading title={m.login_title()} lead={env.VITE_APP_TITLE} />
          <FieldGroup>
            {error === "ended" && (
              <Alert role="note">
                <IconInfoCircle aria-hidden="true" />
                <AlertDescription>{m.login_ended()}</AlertDescription>
              </Alert>
            )}
            <noscript>
              <Alert role="note">
                <IconInfoCircle aria-hidden="true" />
                <AlertDescription>{m.login_no_script()}</AlertDescription>
              </Alert>
            </noscript>
            <PasswordForm returnTo={returnTo} />
          </FieldGroup>
        </CardContent>
      </Card>
    </Page>
  )
}
