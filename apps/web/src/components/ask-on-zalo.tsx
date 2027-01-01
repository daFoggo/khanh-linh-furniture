import { IconCheck } from "@tabler/icons-react"
import { ButtonLink } from "@workspace/ui/components/button"
import { NoteStatus } from "@workspace/ui/components/facts"
import { cn } from "@workspace/ui/lib/utils"
import { useState } from "react"
import type { ReactNode, Ref } from "react"
import { ZaloIcon } from "./zalo-icon"

import { m } from "@/paraglide/messages"

export function AskOnZalo({
  zalo,
  text,
  code,
  products,
  size,
  className,
  ref,
  children = m.zalo_ask(),
  copiedLabel = m.zalo_copied(),
  notCopiedLabel,
}: {
  zalo: string
  text: string
  code: string
  products: number[]
  size?: "default" | "lg"
  className?: string
  ref?: Ref<HTMLAnchorElement>
  children?: ReactNode
  copiedLabel?: string
  notCopiedLabel?: string
}) {
  const [answer, setAnswer] = useState<{ text: string; isCopied: boolean }>()

  const isAboutThis = answer?.text === text
  const isSwapped = isAboutThis && answer.isCopied

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setAnswer({ text, isCopied: true })
    } catch {
      setAnswer({ text, isCopied: false })
    }
  }

  return (
    <>
      <ButtonLink
        ref={ref}
        size={size}
        className={cn("inline-grid", className)}
        href={`https://zalo.me/${zalo}`}
        data-products={products.join()}
        target="_blank"
        rel="noopener"
        onClick={() => void copy()}
      >
        <span
          className={cn(
            "col-start-1 row-start-1 inline-flex items-center justify-center gap-2 transition-[opacity,translate] duration-200 ease-expressive",
            isSwapped && "-translate-y-1 opacity-0"
          )}
        >
          <ZaloIcon />
          {children}
        </span>
        <span
          aria-hidden="true"
          className={cn(
            "col-start-1 row-start-1 inline-flex items-center justify-center gap-2 transition-[opacity,translate] duration-200 ease-expressive",
            isSwapped ? "translate-y-0 opacity-100" : "translate-y-1 opacity-0"
          )}
        >
          <IconCheck data-icon="inline-start" aria-hidden="true" />
          {m.zalo_copied_short()}
        </span>
      </ButtonLink>
      <NoteStatus>
        {isAboutThis &&
          (answer.isCopied
            ? copiedLabel
            : (notCopiedLabel ?? m.zalo_not_copied({ code })))}
      </NoteStatus>
    </>
  )
}
