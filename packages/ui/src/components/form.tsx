import * as React from "react"

function Form(props: React.ComponentProps<"form">) {
  return <form data-slot="form" {...props} />
}

/* A value that goes along with the form and is not shown. An `Input` would bring the script of a field. */
function FormValue(props: { name: string; value: string }) {
  return <input type="hidden" data-slot="form-value" {...props} />
}

export { Form, FormValue }
