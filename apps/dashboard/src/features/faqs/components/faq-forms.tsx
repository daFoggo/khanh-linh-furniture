import { useMutation, useSuspenseQuery } from "@tanstack/react-query"
import {
  useIsDirty,
  validationLogic,
} from "@workspace/core/form/create-app-form"
import { faqSchema } from "@workspace/db/content"
import type { Faq } from "@workspace/db/content"
import { marks } from "@workspace/db/marks"
import type { Mark } from "@workspace/db/marks"
import { DialogBody } from "@workspace/ui/components/dialog"
import { FieldGroup, FieldMarks } from "@workspace/ui/components/field"
import { useRef, useState } from "react"
import type { ReactNode } from "react"

import { ConfirmDialog } from "@/components/confirm-dialog"
import { useAppForm } from "@/components/form"
import { isStale, NewerVersion, StaleNotice } from "@/components/stale-notice"
import { WorkDialog, WorkDialogFooter } from "@/components/work-dialog"
import { finish } from "@/lib/finish"
import { m } from "@/paraglide/messages"
import {
  createFaqMutation,
  faqsQuery,
  hideFaqMutation,
  updateFaqMutation,
} from "../queries"
import type { SavedFaq } from "../schemas"
import { FaqError } from "./faq-error"
import { FaqStatus } from "./faq-status"
import { FaqText } from "./faq-text"

type Props = { faq: SavedFaq; onClose: () => void }

const markNames: Record<Mark, () => string> = {
  coc: m.faqs_mark_deposit,
  ngay: m.faqs_mark_city,
  xa: m.faqs_mark_far,
  phi: m.faqs_mark_fee,
  free: m.faqs_mark_free,
  tra: m.faqs_mark_return,
}

function MarksHint() {
  return (
    <>
      {m.faqs_answer_hint()}
      <FieldMarks
        marks={marks.map((mark) => [`{${mark}}`, markNames[mark]()])}
      />
    </>
  )
}

function FaqForm({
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
  values: Faq
  isBusy: boolean
  newer?: ReactNode
  failure: unknown
  error: ReactNode
  onStart: () => void
  onSave: (values: Faq) => void
  onClose: () => void
}) {
  const submitted = useRef(values)
  const form = useAppForm({
    defaultValues: values,
    validationLogic,
    validators: { onDynamic: faqSchema },
    onSubmit: () => {
      onSave(submitted.current)
    },
  })

  const isDirty = useIsDirty(form)

  return (
    <WorkDialog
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
          <DialogBody>
            <FieldGroup>
              {newer}
              <form.AppField name="question">
                {(field) => (
                  <field.TextField
                    label={m.faqs_question()}
                    placeholder={m.faqs_question_example()}
                    autoComplete="off"
                  />
                )}
              </form.AppField>
              <form.AppField name="answer">
                {(field) => (
                  <field.TextareaField
                    label={m.faqs_answer()}
                    placeholder={m.faqs_answer_example()}
                    hint={<MarksHint />}
                  />
                )}
              </form.AppField>
              {error}
            </FieldGroup>
          </DialogBody>
          <WorkDialogFooter isBusy={isBusy}>
            <form.SubmitButton pending={isBusy}>{action}</form.SubmitButton>
          </WorkDialogFooter>
        </form.Form>
      </form.AppForm>
    </WorkDialog>
  )
}

const noFaq: Faq = { question: "", answer: "" }

export function NewFaqDialog({ onClose }: Pick<Props, "onClose">) {
  const create = useMutation(createFaqMutation)

  return (
    <FaqForm
      title={m.faqs_add()}
      action={m.faqs_add()}
      values={noFaq}
      isBusy={create.isPending}
      failure={create.error}
      error={create.isError && <FaqError error={create.error} />}
      onStart={create.reset}
      onSave={(values) => {
        create.mutate(values, {
          onSuccess: () => {
            finish(m.faqs_added(), onClose)
          },
        })
      }}
      onClose={onClose}
    />
  )
}

export function EditFaqDialog({ faq, onClose }: Props) {
  const update = useMutation(updateFaqMutation)
  const { refetch } = useSuspenseQuery(faqsQuery)
  const [seen, setSeen] = useState(faq)
  const [isUnread, setIsUnread] = useState(false)
  const { id } = faq

  const showNewer = async () => {
    const { data } = await refetch()
    const newer = data?.find((other) => other.id === id) ?? seen
    setIsUnread(newer.version === seen.version)
    if (newer.version === seen.version) return
    update.reset()
    setSeen(newer)
  }

  return (
    <FaqForm
      title={m.faqs_edit_title()}
      action={m.save()}
      values={{ question: faq.question, answer: faq.answer }}
      isBusy={update.isPending}
      newer={
        seen.version !== faq.version && (
          <NewerVersion key={seen.version}>
            {seen.isHidden !== faq.isHidden && (
              <div>
                <FaqStatus isHidden={seen.isHidden} />
              </div>
            )}
            <FaqText {...seen} />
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
          <FaqError error={update.error} unanswered={m.save_unanswered_faq()} />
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
    title: m.faqs_hide_title,
    text: m.faqs_hide_text,
    action: m.faqs_hide,
    done: m.faqs_hidden_done,
  },
  show: {
    title: m.faqs_show_title,
    text: m.faqs_show_text,
    action: m.faqs_show,
    done: m.faqs_shown_done,
  },
}

export function HideFaqDialog({ faq, onClose }: Props) {
  const hide = useMutation(hideFaqMutation)
  const { data: faqs } = useSuspenseQuery(faqsQuery)
  const { id, isHidden } = faq
  const { question, version } = faqs.find((other) => other.id === id) ?? faq
  const texts = hideTexts[isHidden ? "show" : "hide"]

  return (
    <ConfirmDialog
      title={texts.title()}
      text={texts.text({ question })}
      action={texts.action()}
      isBusy={hide.isPending}
      failure={hide.error}
      error={hide.isError && <FaqError error={hide.error} />}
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
