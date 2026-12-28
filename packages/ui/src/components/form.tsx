import * as React from "react"

function Form(props: React.ComponentProps<"form">) {
  return <form data-slot="form" {...props} />
}

export { Form }
