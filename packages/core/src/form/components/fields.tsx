import { IconEye, IconEyeOff } from "@tabler/icons-react"
import { createFormHookContexts, useSelector } from "@tanstack/react-form"
import { useHydrated } from "@tanstack/react-router"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@workspace/ui/components/input-group"
import {
  NativeSelect,
  NativeSelectOption,
} from "@workspace/ui/components/native-select"
import { Textarea } from "@workspace/ui/components/textarea"
import { useId, useState } from "react"
import type { ChangeEvent, ComponentProps, ReactNode } from "react"

const { fieldContext, formContext, useFieldContext, useFormContext } =
  createFormHookContexts()

export { fieldContext, formContext, useFormContext }

type TextInput = HTMLInputElement | HTMLTextAreaElement
type TextProps = { label: string; hint?: string } & Pick<
  ComponentProps<"input">,
  "autoComplete" | "maxLength" | "placeholder"
>

function useTextField(hint: string | undefined) {
  const field = useFieldContext<string>()
  const id = useId()
  const { errors, isValid } = field.state.meta
  const [leftFilled, setLeftFilled] = useState(false)
  const submitted = useSelector(
    field.form.store,
    ({ submissionAttempts }) => submissionAttempts > 0
  )
  const isWrong = !isValid && (submitted || leftFilled)

  return {
    errors: isWrong ? errors : [],
    input: {
      id,
      name: field.name,
      ref: (input: TextInput | null) => {
        if (input && input.value !== field.state.value) {
          field.handleChange(input.value)
        }
      },
      value: field.state.value,
      "aria-invalid": isWrong,
      "aria-describedby": isWrong || hint ? `${id}-text` : undefined,
      onBlur: () => {
        field.handleBlur()
        setLeftFilled(field.state.value !== "")
      },
      onChange: (event: ChangeEvent<TextInput>) => {
        field.handleChange(event.target.value)
      },
    },
  }
}

function LabelledField({
  id,
  label,
  hint,
  errors,
  children,
}: {
  id: string
  label: string
  hint: string | undefined
  errors: ({ message?: string } | undefined)[]
  children: ReactNode
}) {
  return (
    <Field data-invalid={errors.length > 0}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      {children}
      {errors.length > 0 ? (
        <FieldError id={`${id}-text`} errors={errors} />
      ) : (
        hint && <FieldDescription id={`${id}-text`}>{hint}</FieldDescription>
      )}
    </Field>
  )
}

export function TextField({
  label,
  hint,
  type = "text",
  ...props
}: TextProps & { type?: "text" | "email" }) {
  const { errors, input } = useTextField(hint)

  return (
    <LabelledField id={input.id} label={label} hint={hint} errors={errors}>
      <Input {...props} {...input} type={type} />
    </LabelledField>
  )
}

export function TextareaField({
  label,
  hint,
  ...props
}: Pick<TextProps, "label" | "hint" | "maxLength">) {
  const { errors, input } = useTextField(hint)

  return (
    <LabelledField id={input.id} label={label} hint={hint} errors={errors}>
      <Textarea {...props} {...input} />
    </LabelledField>
  )
}

export function PasswordField({
  label,
  hint,
  showLabel,
  hideLabel,
  ...props
}: TextProps & { showLabel: string; hideLabel: string }) {
  const { errors, input } = useTextField(hint)
  const [isShown, setIsShown] = useState(false)
  const hydrated = useHydrated()

  return (
    <LabelledField id={input.id} label={label} hint={hint} errors={errors}>
      <InputGroup>
        <InputGroupInput
          {...props}
          {...input}
          type={isShown ? "text" : "password"}
        />
        <InputGroupAddon align="inline-end">
          <InputGroupButton
            size="icon-sm"
            aria-label={isShown ? hideLabel : showLabel}
            disabled={!hydrated}
            onClick={() => {
              setIsShown(!isShown)
            }}
          >
            {isShown ? (
              <IconEyeOff aria-hidden="true" />
            ) : (
              <IconEye aria-hidden="true" />
            )}
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
    </LabelledField>
  )
}

export function ChoiceField({
  label,
  choices,
}: {
  label: string
  choices: { value: string; label: string }[]
}) {
  const field = useFieldContext<string>()
  const id = useId()

  return (
    <LabelledField
      id={id}
      label={label}
      hint={undefined}
      errors={field.state.meta.errors}
    >
      <NativeSelect
        id={id}
        name={field.name}
        value={field.state.value}
        aria-invalid={!field.state.meta.isValid}
        onBlur={field.handleBlur}
        onChange={(event) => {
          field.handleChange(event.target.value)
        }}
      >
        {choices.map((choice) => (
          <NativeSelectOption key={choice.value} value={choice.value}>
            {choice.label}
          </NativeSelectOption>
        ))}
      </NativeSelect>
    </LabelledField>
  )
}
