import { Textarea } from "@workspace/ui/components/textarea"
import type { ComponentProps, ReactNode } from "react"

import { LabelledField, useFieldControl } from "./fields"

export function TextareaField({
  label,
  hint: fullHint,
  ...props
}: { label: string; hint?: ReactNode; placeholder: string } & Pick<
  ComponentProps<"textarea">,
  "maxLength"
>) {
  const { errors, hint, input } = useFieldControl<HTMLTextAreaElement>(fullHint)

  return (
    <LabelledField id={input.id} label={label} hint={hint} errors={errors}>
      <Textarea {...props} {...input} />
    </LabelledField>
  )
}
