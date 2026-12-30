import { globSync, readFileSync } from "node:fs"
import { matchesGlob } from "node:path"

import { RuleTester } from "vite-plus/lint/plugins-dev"
import { describe, expect, it, test } from "vite-plus/test"

import { componentsOnly, confirmAfterAnswer } from "../lint-markup"

RuleTester.describe = describe
RuleTester.it = it

const tester = new RuleTester({
  languageOptions: { parserOptions: { lang: "tsx" } },
})
const raw = [{ messageId: "raw" }]

tester.run("components-only", componentsOnly, {
  valid: [
    "const a = <div><Card /></div>",
    "const a = <section><h2>{title}</h2><p>{text}</p></section>",
    "const a = <ul><li><span /></li></ul>",
    "const a = <svg><path /></svg>",
    "const a = <ButtonLink render={<Link to='/' />} />",
    "const a = <form.Form />",
    "const a = createElement(Card)",
    "const a = createElement('p')",
  ],
  invalid: [
    { code: "const a = <form />", errors: raw },
    { code: "const a = <img alt='' />", errors: raw },
    { code: "const a = <main />", errors: raw },
    { code: "const a = <hr />", errors: raw },
    { code: "const a = <details />", errors: raw },
    { code: "const a = <CardTitle render={<a />} />", errors: raw },
    { code: "const a = createElement('input')", errors: raw },
    { code: "const a = React.createElement('table')", errors: raw },
    {
      code: "const a = <button />",
      errors: [{ messageId: "raw", data: { tag: "button", use: "Button" } }],
    },
  ],
})

const saved = "toast.add({ type: 'success', title: m.saved() })"
tester.run("confirm-after-answer", confirmAfterAnswer, {
  valid: [
    `useAppForm({ onSubmit: async () => { await save.mutateAsync(); ${saved} } })`,
    `useAppForm({ validators: { onSubmitAsync: async () => { await send(); ${saved} } }, onSubmit: close })`,
    `useAppForm({ validators: { onSubmitAsync: send }, onSubmit: () => { toast.add({ title }) } })`,
    "useAppForm({ validators: { onSubmitAsync: async () => { await send(); finish(m.saved(), onClose) } } })",
    `save.mutate(value, { onSuccess: () => { ${saved} } })`,
    `useAppForm({ validators: { onSubmitAsync: check }, onSubmit: () => { save.mutate(v, { onSuccess: () => { ${saved} } }) } })`,
  ],
  invalid: [
    {
      code: `useAppForm({ validators: { onSubmitAsync: send }, onSubmit: () => { ${saved} } })`,
      errors: [{ messageId: "early" }],
    },
    {
      code: "useAppForm({ validators: { onSubmitAsync: send }, onSubmit: () => { finish(m.saved(), onClose) } })",
      errors: [{ messageId: "early" }],
    },
    {
      code: `useAppForm({ validators: { onSubmitAsync: send }, onSubmit() { if (done) { ${saved} } } })`,
      errors: [{ messageId: "early" }],
    },
  ],
})

const waives = (source: string) =>
  [...source.matchAll(/(?:oxlint|eslint)-disable(?:-next-line|-line)?(.*)/g)]
    .map(([, rest = ""]) => rest.split(/ -- |\*\//)[0]?.trim())
    .some((rules) => !rules || rules.includes("markup/"))

test.each([
  ["// oxlint-disable-next-line markup/components-only -- because", true],
  ["{/* eslint-disable outtrue/a, markup/components-only -- because */}", true],
  ["/* oxlint-disable */", true],
  ["// oxlint-disable-next-line -- because", true],
  ["// oxlint-disable-next-line outtrue/no-raw-values -- because", false],
])("%s", (source, expected) => {
  expect(waives(source)).toBe(expected)
})

test("no app file waives these rules", () => {
  const root = new URL("../../", import.meta.url)
  const files = globSync("apps/*/src/**/*.tsx", {
    cwd: root,
    exclude: ["**/kc.gen.tsx"],
  })
  expect(files.length).toBeGreaterThan(0)
  expect(
    files.filter((file) => waives(readFileSync(new URL(file, root), "utf8")))
  ).toEqual([])
})

test("the rules are on for every app and the shared code", async () => {
  const { default: config } = await import("../../vite.config")
  const on = config.lint?.overrides?.find(
    ({ rules }) => rules?.["markup/components-only"] === "error"
  )
  expect(on?.rules?.["react/no-danger"]).toBe("error")
  expect(on?.rules?.["markup/confirm-after-answer"]).toBe("error")
  const isOn = (file: string) =>
    on?.files.some((glob) => matchesGlob(file, glob))
  for (const place of ["apps/web", "apps/a-third-app", "packages/core"])
    expect(isOn(`${place}/src/a.tsx`)).toBe(true)
})
