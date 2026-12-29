import { useHydrated } from "@tanstack/react-router"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"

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
  const { errors, hint, input, setValue } = useFieldControl(fullHint)
  const hydrated = useHydrated()

  return (
    <LabelledField id={input.id} label={label} hint={hint} errors={errors}>
      <Select
        items={choices}
        name={input.name}
        value={input.value}
        onValueChange={(next) => {
          if (next !== null) setValue(next)
        }}
      >
        <SelectTrigger
          id={input.id}
          aria-invalid={input["aria-invalid"]}
          aria-describedby={input["aria-describedby"]}
          disabled={!hydrated}
          onBlur={input.onBlur}
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            {choices.map((choice) => (
              <SelectItem key={choice.value} value={choice.value}>
                {choice.label}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
    </LabelledField>
  )
}
