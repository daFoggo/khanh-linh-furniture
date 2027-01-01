export const entities = [
  "product",
  "room",
  "promotion",
  "faq",
  "showroom",
  "setting",
  "post",
] as const
export type Entity = (typeof entities)[number]

export const actions = [
  "created",
  "saved",
  "hidden",
  "shown",
  "published",
  "restored",
] as const
export type Action = (typeof actions)[number]

export type Revision = {
  version: number
  action: Action
  by: string | null
  at: Date
}
