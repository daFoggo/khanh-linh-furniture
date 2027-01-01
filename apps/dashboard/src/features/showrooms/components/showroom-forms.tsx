import { useMutation, useSuspenseQuery } from "@tanstack/react-query"
import {
  useIsDirty,
  validationLogic,
} from "@workspace/core/form/create-app-form"
import { showroomSchema } from "@workspace/db/content"
import type { Showroom } from "@workspace/db/content"
import { FieldGroup } from "@workspace/ui/components/field"
import { useRef, useState } from "react"
import type { ReactNode } from "react"

import { ConfirmDialog } from "@/components/confirm-dialog"
import { useAppForm } from "@/components/form"
import { isStale, NewerVersion, StaleNotice } from "@/components/stale-notice"
import {
  WorkDrawer,
  WorkDrawerBody,
  WorkDrawerFooter,
} from "@/components/work-drawer"
import { finish } from "@/lib/finish"
import { m } from "@/paraglide/messages"
import {
  createShowroomMutation,
  hideShowroomMutation,
  showroomsQuery,
  updateShowroomMutation,
} from "../queries"
import type { SavedShowroom } from "../schemas"
import { ShowroomError } from "./showroom-error"
import { ShowroomStatus } from "./showroom-status"
import { ShowroomText } from "./showroom-text"

type Props = { showroom: SavedShowroom; onClose: () => void }

function ShowroomForm({
  title,
  action,
  values,
  isBusy,
  newer,
  failure,
  error,
  onStart,
  onSave,
  onClose,
}: {
  title: string
  action: string
  values: Showroom
  isBusy: boolean
  newer?: ReactNode
  failure: unknown
  error: ReactNode
  onStart: () => void
  onSave: (values: Showroom) => void
  onClose: () => void
}) {
  const submitted = useRef(values)
  const form = useAppForm({
    defaultValues: values,
    validationLogic,
    validators: { onDynamic: showroomSchema },
    onSubmit: () => {
      onSave(submitted.current)
    },
  })

  const isDirty = useIsDirty(form)

  return (
    <WorkDrawer
      title={title}
      size="lg"
      isBusy={isBusy}
      isDirty={isDirty}
      failure={failure}
      onClose={onClose}
    >
      <form.AppForm>
        <form.Form
          onSubmitCapture={() => {
            onStart()
            submitted.current = form.state.values
          }}
        >
          <WorkDrawerBody>
            <FieldGroup>
              {newer}
              <form.AppField name="name">
                {(field) => (
                  <field.TextField
                    label={m.showrooms_name()}
                    placeholder={m.showrooms_name_example()}
                    autoComplete="off"
                  />
                )}
              </form.AppField>
              <form.AppField name="address">
                {(field) => (
                  <field.TextField
                    label={m.showrooms_address()}
                    placeholder={m.showrooms_address_example()}
                    autoComplete="off"
                  />
                )}
              </form.AppField>
              {error}
            </FieldGroup>
          </WorkDrawerBody>
          <WorkDrawerFooter isBusy={isBusy}>
            <form.SubmitButton pending={isBusy}>{action}</form.SubmitButton>
          </WorkDrawerFooter>
        </form.Form>
      </form.AppForm>
    </WorkDrawer>
  )
}

const noShowroom: Showroom = { name: "", address: "" }

export function NewShowroomDialog({ onClose }: Pick<Props, "onClose">) {
  const create = useMutation(createShowroomMutation)

  return (
    <ShowroomForm
      title={m.showrooms_add()}
      action={m.showrooms_add()}
      values={noShowroom}
      isBusy={create.isPending}
      failure={create.error}
      error={create.isError && <ShowroomError error={create.error} />}
      onStart={create.reset}
      onSave={(values) => {
        create.mutate(values, {
          onSuccess: () => {
            finish(m.showrooms_added(), onClose)
          },
        })
      }}
      onClose={onClose}
    />
  )
}

export function EditShowroomDialog({ showroom, onClose }: Props) {
  const update = useMutation(updateShowroomMutation)
  const { refetch } = useSuspenseQuery(showroomsQuery)
  const [seen, setSeen] = useState(showroom)
  const [isUnread, setIsUnread] = useState(false)
  const { id } = showroom

  const showNewer = async () => {
    const { data } = await refetch()
    const newer = data?.find((other) => other.id === id) ?? seen
    setIsUnread(newer.version === seen.version)
    if (newer.version === seen.version) return
    update.reset()
    setSeen(newer)
  }

  return (
    <ShowroomForm
      title={m.showrooms_edit_title()}
      action={m.save()}
      values={{ name: showroom.name, address: showroom.address }}
      isBusy={update.isPending}
      newer={
        seen.version !== showroom.version && (
          <NewerVersion key={seen.version}>
            {seen.isHidden !== showroom.isHidden && (
              <div>
                <ShowroomStatus isHidden={seen.isHidden} />
              </div>
            )}
            <ShowroomText name={seen.name} address={seen.address} />
          </NewerVersion>
        )
      }
      failure={update.error}
      error={
        update.isError &&
        (isStale(update.error) ? (
          <StaleNotice
            isUnread={isUnread}
            onShow={() => {
              void showNewer()
            }}
          />
        ) : (
          <ShowroomError error={update.error} />
        ))
      }
      onStart={update.reset}
      onSave={(values) => {
        update.mutate(
          { id, version: seen.version, ...values },
          {
            onSuccess: () => {
              finish(m.save_done(), onClose)
            },
          }
        )
      }}
      onClose={onClose}
    />
  )
}

const hideTexts = {
  hide: {
    title: m.showrooms_hide_title,
    text: m.showrooms_hide_text,
    action: m.showrooms_hide,
    done: m.showrooms_hidden_done,
  },
  show: {
    title: m.showrooms_show_title,
    text: m.showrooms_show_text,
    action: m.showrooms_show,
    done: m.showrooms_shown_done,
  },
}

export function HideShowroomDialog({ showroom, onClose }: Props) {
  const hide = useMutation(hideShowroomMutation)
  const { data: showrooms } = useSuspenseQuery(showroomsQuery)
  const { id, isHidden } = showroom
  const { name, version } =
    showrooms.find((other) => other.id === id) ?? showroom
  const texts = hideTexts[isHidden ? "show" : "hide"]

  return (
    <ConfirmDialog
      title={texts.title()}
      text={texts.text({ name })}
      action={texts.action()}
      isBusy={hide.isPending}
      failure={hide.error}
      error={hide.isError && <ShowroomError error={hide.error} />}
      onConfirm={() => {
        hide.mutate(
          { id, version, isHidden: !isHidden },
          {
            onSuccess: () => {
              finish(texts.done(), onClose)
            },
          }
        )
      }}
      onClose={onClose}
    />
  )
}
