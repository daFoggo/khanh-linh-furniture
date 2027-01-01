import { Link } from "@tanstack/react-router"

import { m } from "@/paraglide/messages"
import { listContents } from "../blocks"
import type { ArticleBlock } from "../blocks"

export function ArticleContents({ content }: { content: ArticleBlock[] }) {
  const headings = listContents(content)
  if (headings.length === 0) return null
  return (
    <nav
      aria-labelledby="noi-dung-bai"
      className="flex flex-col gap-2 rounded-card bg-tone p-3 corner md:p-5"
    >
      <h2 id="noi-dung-bai" className="px-3 pt-2 text-lg font-semibold">
        {m.article_contents()}
      </h2>
      <ol className="gap-x-4 md:columns-2">
        {headings.map(({ id, title }, place) => (
          <li key={id} className="break-inside-avoid">
            <Link
              to="."
              hash={id}
              activeOptions={{ includeHash: true }}
              className="flex control items-baseline gap-3 rounded-xl px-3 py-2.5 leading-snug transition-colors hover:bg-tone-2 focus-visible:-outline-offset-2"
            >
              <span
                aria-hidden="true"
                className="min-w-5 text-sm text-muted-foreground tabular-nums"
              >
                {place + 1}
              </span>
              <span className="min-w-0 text-pretty wrap-anywhere">{title}</span>
            </Link>
          </li>
        ))}
      </ol>
    </nav>
  )
}
