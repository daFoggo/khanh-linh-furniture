import { validationLogic } from "@workspace/core/form/create-app-form"
import type * as NativeSelectModule from "@workspace/ui/components/native-select"
import { renderToStaticMarkup } from "react-dom/server"
import { expect, test, vi } from "vite-plus/test"
import { z } from "zod/mini"

import { useAppForm } from "../form"

const captured = vi.hoisted<{
  ref?: ((node: HTMLSelectElement | null) => void) | undefined
}>(() => ({}))

vi.mock("@workspace/ui/components/native-select", async (load) => {
  const actual = await load<typeof NativeSelectModule>()
  return {
    ...actual,
    NativeSelect: (props: Parameters<typeof actual.NativeSelect>[0]) => {
      if (typeof props.ref === "function") captured.ref = props.ref
      return actual.NativeSelect(props)
    },
  }
})

const choices = [
  { value: "", label: "Pick" },
  { value: "staff", label: "Staff" },
  { value: "owner", label: "Owner" },
]

function renderChoice({
  value,
  submitted,
  errors,
  hint,
}: {
  value: string
  submitted: boolean
  errors: { message: string }[]
  hint?: string
}) {
  captured.ref = undefined
  let latest = value
  function Harness() {
    const form = useAppForm({
      defaultValues: { role: value },
      validationLogic,
      validators: { onDynamic: z.object({ role: z.enum(["staff", "owner"]) }) },
    })
    if (submitted) {
      form.baseStore.setState((state) => ({
        ...state,
        submissionAttempts: 1,
      }))
    }
    if (errors.length > 0) {
      form.setFieldMeta("role", (prev) => ({
        ...prev,
        errorMap: { onDynamic: errors },
      }))
    }
    return (
      <form.AppField name="role">
        {(field) => {
          const origHandleChange = field.handleChange.bind(field)
          field.handleChange = (next) => {
            if (typeof next === "string") latest = next
            origHandleChange(next)
          }
          return (
            <field.ChoiceField label="Role" hint={hint} choices={choices} />
          )
        }}
      </form.AppField>
    )
  }
  const html = renderToStaticMarkup(<Harness />)
  return { html, getLatest: () => latest }
}

test("ChoiceField hides errors before submit and links aria-describedby once wrong", () => {
  const before = renderChoice({
    value: "",
    submitted: false,
    errors: [{ message: "Pick one of these" }],
  })
  expect(before.html).toContain('aria-invalid="false"')
  expect(before.html).not.toContain("aria-describedby")
  expect(before.html).not.toContain("Pick one of these")

  const after = renderChoice({
    value: "",
    submitted: true,
    errors: [{ message: "Pick one of these" }],
    hint: "Controls dashboard access",
  })
  expect(after.html).toContain('aria-invalid="true"')
  const described = /aria-describedby="([^"]+)"/.exec(after.html)?.[1] ?? ""
  const ids = described.split(" ")
  expect(ids).toHaveLength(2)
  expect(ids[0]).toMatch(/-error$/)
  expect(ids[1]).toMatch(/-hint$/)
  for (const id of ids) expect(after.html).toContain(`id="${id}"`)
  expect(after.html).toContain("Pick one of these")
  expect(after.html).toContain("Controls dashboard access")
})

test("ChoiceField keeps a choice picked before hydration", () => {
  const { getLatest } = renderChoice({
    value: "staff",
    submitted: false,
    errors: [],
  })
  expect(captured.ref).toBeDefined()
  // @ts-expect-error -- fake select element without a DOM environment
  captured.ref?.({ value: "owner" })
  expect(getLatest()).toBe("owner")
})
