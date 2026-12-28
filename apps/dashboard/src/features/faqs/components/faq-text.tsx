import type { Faq } from "@workspace/db/content"
import { PlainText } from "@workspace/ui/components/plain-text"

export function FaqText({ question, answer }: Faq) {
  return (
    <div className="flex flex-col gap-1">
      <PlainText weight="medium">{question}</PlainText>
      <PlainText>{answer}</PlainText>
    </div>
  )
}
