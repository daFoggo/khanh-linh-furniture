import { useMutation } from "@tanstack/react-query"

import { ConfirmDialog } from "@/components/confirm-dialog"
import { finish } from "@/lib/finish"
import { m } from "@/paraglide/messages"
import { hidePostMutation } from "../queries"
import { PostError } from "./post-error"

export function HidePostDialog({
  post: { id, version, name, hiddenAt },
  onChanged,
  onClose,
}: {
  post: { id: number; version: number; name: string; hiddenAt: Date | null }
  onChanged?: (version: number) => void
  onClose: () => void
}) {
  const hide = useMutation(hidePostMutation)

  return (
    <ConfirmDialog
      title={hiddenAt ? m.posts_show_title() : m.posts_hide_title()}
      text={
        hiddenAt ? m.posts_show_text({ name }) : m.posts_hide_text({ name })
      }
      action={hiddenAt ? m.posts_show() : m.posts_hide()}
      isBusy={hide.isPending}
      failure={hide.error}
      error={hide.isError && <PostError error={hide.error} />}
      onConfirm={() => {
        hide.mutate(
          { id, version, isHidden: !hiddenAt },
          {
            onSuccess: (saved) => {
              onChanged?.(saved.version)
              finish(
                hiddenAt ? m.posts_shown_done() : m.posts_hidden_done(),
                onClose
              )
            },
          }
        )
      }}
      onClose={onClose}
    />
  )
}
