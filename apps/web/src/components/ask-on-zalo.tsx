import { IconMessageCircle } from "@tabler/icons-react"
import { ButtonLink } from "@workspace/ui/components/button"
import { NoteStatus } from "@workspace/ui/components/facts"
import { useState } from "react"
import type { ReactNode, Ref } from "react"

import { m } from "@/paraglide/messages"

export function AskOnZalo({
  zalo,
  text,
  code,
  size,
  className,
  ref,
  children = m.zalo_ask(),
}: {
  zalo: string
  text: string
  code: string
  size?: "default" | "lg"
  className?: string
  ref?: Ref<HTMLAnchorElement>
  children?: ReactNode
}) {
  const [answer, setAnswer] = useState<{ text: string; isCopied: boolean }>()
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setAnswer({ text, isCopied: true })
    } catch {
      setAnswer({ text, isCopied: false })
    }
  }
  const isAboutThis = answer?.text === text
  return (
    <>
      <ButtonLink
        ref={ref}
        size={size}
        className={className}
        href={`https://zalo.me/${zalo}`}
        target="_blank"
        rel="noopener"
        onClick={() => void copy()}
      >
        <IconMessageCircle data-icon="inline-start" aria-hidden="true" />
        {children}
      </ButtonLink>
      <NoteStatus>
        {isAboutThis &&
          (answer.isCopied ? m.zalo_copied() : m.zalo_not_copied({ code }))}
      </NoteStatus>
    </>
  )
}
