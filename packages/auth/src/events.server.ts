export const authEvents = [
  "sign-in-failed",
  "sign-in-blocked",
  "signed-in",
  "password-changed",
  "password-reset",
  "account-created",
  "account-locked",
  "account-unlocked",
  "role-changed",
] as const

export type AuthEvent = (typeof authEvents)[number]
