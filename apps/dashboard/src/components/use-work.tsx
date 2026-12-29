import { Fragment, useState } from "react"
import type { ReactNode } from "react"

export function useWork<Work>(
  render: (work: Work, onClose: () => void) => ReactNode
) {
  const [opened, setOpened] = useState<{ work: Work; count: number }>()
  const open = (work: Work) => {
    setOpened((last) => ({ work, count: (last?.count ?? 0) + 1 }))
  }
  const close = () => {
    setOpened((last) => (last === opened ? undefined : last))
  }
  const element = opened && (
    <Fragment key={opened.count}>{render(opened.work, close)}</Fragment>
  )
  return [element, open] as const
}
