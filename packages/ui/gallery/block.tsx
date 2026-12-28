import type { ReactNode } from "react"

export function Block({
  id,
  title,
  children,
}: {
  id: string
  title: string
  children: ReactNode
}) {
  return (
    <section id={id} aria-label={title} className="flex flex-col gap-6">
      <h2 className="text-heading">{title}</h2>
      {children}
    </section>
  )
}
