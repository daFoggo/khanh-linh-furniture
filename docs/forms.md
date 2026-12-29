# Forms and toasts

## Build a form

`useAppForm` in `src/components/form.ts` is the one way to build a form. It is `createAppForm` from `@workspace/core/form/create-app-form` with the messages of the app. `features/password/components/password-page.tsx` in the dashboard is an example.

```tsx
const save = useMutation(saveItemMutation)
const submitted = useRef({ name: "" })
const form = useAppForm({
  defaultValues: { name: "" },
  validationLogic,
  validators: { onDynamic: itemSchema },
  onSubmit: () => {
    save.mutate(submitted.current)
  },
})

return (
  <form.AppForm>
    <form.Form
      onSubmitCapture={() => {
        save.reset()
        submitted.current = form.state.values
      }}
    >
      <FieldGroup>
        <form.AppField name="name">
          {(field) => <field.TextField label={m.item_name()} />}
        </form.AppField>
        <form.SubmitButton pending={save.isPending}>
          {m.item_save()}
        </form.SubmitButton>
      </FieldGroup>
    </form.Form>
  </form.AppForm>
)
```

- Pass the schema that the server function validates with. The form checks it to help the user; the server function checks it because anyone can call it.
- `validationLogic` checks on every change. A field shows its error once the visitor leaves it filled, or after a submit. `Form` moves the focus to the first wrong field.
- Send `submitted.current`, not the `value` that the form passes. The check before a submit takes a moment, and `value` holds what was typed in that moment too.
- Read pending and failure from the mutation. The form state does not know them. `save.reset()` in `onSubmitCapture` removes the message of the last failure before each attempt. `onSubmitInvalid` is too late: after `onSubmitAsync` it can delete the failure that just arrived.
- `SubmitButton` is disabled until the page is ready and while `pending`, never for a wrong value. Any other button that only works with JavaScript, such as **Đăng xuất**, needs `disabled={!useHydrated()}` too.
- A button that sends holds `<Spinner />` before its label, and has `disabled` with `focusableWhenDisabled`. It keeps its width, its color and the focus. `SubmitButton` does this.
- `TextField` and `TextareaField` require a `placeholder`, because a field [has no edge](ui.md#states-without-a-border). Write "Ví dụ: …", or what to do in a field for a password. `ChoiceField` shows a list of values with shadcn's `Select`; it is disabled until the page is ready.
- `TextField`, `TextareaField` and `PasswordField` keep what a person or a password manager entered before the page was ready. A new kind of field goes beside `packages/core/src/form/components/fields.tsx`, uses `useFieldControl` so it keeps the same `ref`, blur and `aria-describedby` rules, and is registered in `@workspace/core/form/create-editing-form` when only editing apps use it.

## Error messages

Schemas hold no text. `createAppForm` turns the code of a failed check into a message. A check that is not listed there shows "Giá trị này không được chấp nhận. Hãy thử giá trị khác.", so add a line there and [a message](language-and-search.md#write-text) when a form uses a new one. A rule of our own, `z.refine(…, { params: { code: "unknown-mark" } })`, gets its text by that code from `codes` in `src/components/form.ts`.

## Show what the server rejects

The form cannot know that a name is taken. `NewAccountDialog` in `features/accounts/components/account-forms.tsx` of the dashboard is the example: send from `onSubmitAsync`, and give the error to `fieldErrors` with a message for each `code` or status you expect:

```tsx
validators: {
  onDynamic: itemSchema,
  onSubmitAsync: async () => {
    try {
      await create.mutateAsync(submitted.current)
    } catch (error) {
      const fields = fieldErrors<keyof NewItem>(error, {
        name: { name_taken: m.item_name_taken() },
      })
      return fields && { fields }
    }
    toast.add({ type: "success", title: m.item_saved() })
    return undefined
  },
},
```

Say what went well right there, after `mutateAsync`, and not in `onSubmit`: that one runs after a failure too, and `create.isError` still has the value of the last render in it.

Name the fields with `keyof` the type of the input. A field that you add later and forget here is then a type error; give one that the server never rejects `{}`.

The field gets the message and the focus, and the user can correct it and send again. A field that the server names without a known `code` shows "Giá trị này không được chấp nhận. Hãy thử giá trị khác.". When the server names fields, only those get a message. `fieldErrors` returns `undefined` when no field is at fault: then [show the failure](#show-a-failed-write) next to the form.

## Show a failed write

```tsx
{
  save.isError && (
    <FormError error={save.error} fallback={m.item_save_failed()} />
  )
}
```

`FormError` in `src/components/form-error.tsx` says what helps:

| Failure                                                       | Text                                                             |
| ------------------------------------------------------------- | ---------------------------------------------------------------- |
| 403                                                           | the account cannot do this                                       |
| the browser was offline before sending                        | not sent                                                         |
| no answer: a lost connection, a proxy error, 502, 503 and 504 | it may be saved already, so check first; the text is still there |
| everything else                                               | `fallback`, the form's own text                                  |

Where nothing can be saved twice, such as sign-in, pass the form's own text as `unanswered` too.

### In a drawer

A form opens in `ResponsiveDrawer`, and a question with two answers in `AlertDialog`: [open something over the page](ui.md#open-something-over-the-page). Both stay open while they send, because closing it would hide a failure. After a write without an answer the text says to close it and look at the list, which has been read again. `WorkDrawer` in `src/components/work-drawer.tsx` is the frame for this, and `ConfirmDialog` beside it asks before an action without fields. `WorkDrawerBody` holds the fields; the notice of an ended session scrolls with them, so that the keyboard of a phone leaves room to type.

A page opens them with `useWork` from `src/components/use-work.tsx`. It renders a window only while there is work, and gives each opening a window of its own: nothing typed stays for the next time, and a click that comes while the last window slides away is not lost. `AccountsPage` is the example.

Give `WorkDrawer` `isDirty={useIsDirty(form)}` when it holds a form, and always `failure={save.error}`. `useIsDirty` comes from `@workspace/core/form/create-app-form` and is `false` again when the person puts the old text back.

#### What keeps typed text

While `isDirty` is true, `WorkDrawer` protects the text:

| What happens                                            | What the person sees                                                                            |
| ------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| a swipe, Escape, Cancel, a click outside, Back, Forward | the drawer goes back to its place and asks whether to discard it; the page and the address stay |
| any of these while a save is on its way                 | the drawer stays, and asks nothing                                                              |
| the phone turns, or the window gets wider               | the drawer moves to the other side with the text and the focus                                  |
| a reload, a closed tab, Back out of the app             | the question of the browser                                                                     |
| the session ends                                        | a notice with a link to the sign-in in a new window; after that they save again                 |
| another person signs in                                 | the page loads for that person, without a question, and the text is gone                        |

After a save without an answer it remembers that the text may be saved, until the drawer closes. The question to discard then says "may not be saved", and `StaleNotice` adds that the newer version may be their own. Anything else inside it reads this from `UnsureContext`. Where the list does not show whether the change was saved, pass a text for `unanswered` that names the right place, as `EditFaqDialog` does with the history.

The second Back on Android cannot be cancelled. That is why `useOpenUntil` keeps `open` itself: with `defaultOpen` the drawer would close during a save.

`src/router.tsx` of the dashboard holds two parts of this: a save does not wait for the way to the sign-in, and a Back that was held back does not load the page again.

A failure scrolls into view by itself, because in a long drawer it may be below the fold. A failed read is not a failed save: give it its own text and a button that tries again, as `FaqHistoryDialog` does.

### When somebody else saved first

The server function throws `ApiError(409, { code: "stale" })`. Keep what the person typed: show `StaleNotice` in place of the error, and after its button `NewerVersion` above the fields. The newer version says when it is hidden, and `isUnread` says that it could not be read. From then on send the version they have now seen. `EditFaqDialog` in `features/faqs` is the example.

## Confirm with a toast

```tsx
save.mutate(submitted.current, {
  onSuccess: () => {
    toast.add({ type: "success", title: m.item_saved() })
  },
})
```

Use a toast only for good news that the user may miss. It disappears, so a failure stays next to the form, in an element with `role="alert"`.

`toast` comes from `@workspace/ui/components/toast`. The root route of the dashboard renders its `Toaster` and gives it the translated labels. `apps/web` shows no toast, so it has none. When it needs one, load the `Toaster` with `lazy` after the first action that shows a toast, never in the root route: it adds 12 KB to a page that may weigh [200 KB](testing.md).
