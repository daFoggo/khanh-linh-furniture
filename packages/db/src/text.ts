import { z } from "zod/mini"

const control = /\p{Cc}/u
const multilineControl = /(?![\t\r\n])\p{Cc}/u

export const noControl = z.refine<string>((value) => !control.test(value))
const noControlExceptMultiline = z.refine<string>(
  (value) => !multilineControl.test(value)
)

export const line = (max = 200) =>
  z.string().check(z.trim(), z.minLength(1), z.maxLength(max), noControl)

export const optionalLine = (max = 200) =>
  z.string().check(z.trim(), z.maxLength(max), noControl)

export const multiline = (min: number, max: number) =>
  min > 0
    ? z
        .string()
        .check(
          z.trim(),
          z.minLength(min),
          z.maxLength(max),
          noControlExceptMultiline
        )
    : z.string().check(z.trim(), z.maxLength(max), noControlExceptMultiline)
