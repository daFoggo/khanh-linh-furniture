import type * as React from "react"

function VisuallyHidden({ children }: { children: React.ReactNode }) {
  return <span className="sr-only">{children}</span>
}

/* News that the eye already sees, read aloud when it changes. It must be on the page before the news. */
function SpokenStatus({ children }: { children: React.ReactNode }) {
  return <output className="sr-only">{children}</output>
}

export { SpokenStatus, VisuallyHidden }
