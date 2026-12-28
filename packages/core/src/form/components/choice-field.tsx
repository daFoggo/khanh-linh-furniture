import {
  NativeSelect,
  NativeSelectOption,
} from "@workspace/ui/components/native-select"

import { LabelledField, useFieldControl } from "./fields"

export function ChoiceField({
  label,
  hint: fullHint,
  choices,
}: {
  label: string
  hint?: string
  choices: { value: string; label: string }[]
}) {
  const { errors, hint, input } = useFieldControl<HTMLSelectElement>(fullHint)

  return (
    <LabelledField id={input.id} label={label} hint={hint} errors={errors}>
      <NativeSelect {...input}>
        {choices.map((choice) => (
          <NativeSelectOption key={choice.value} value={choice.value}>
            {choice.label}
          </NativeSelectOption>
        ))}
      </NativeSelect>
    </LabelledField>
  )
}
