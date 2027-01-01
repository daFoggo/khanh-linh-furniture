import { type AdminFilter, adminStatuses } from "@workspace/db/admin-list"

type SearchWord = string | number | boolean
export type UrlSearch<Filter extends AdminFilter> = Omit<Filter, "q"> & {
  q: SearchWord
}

export const defaultListSearch: UrlSearch<AdminFilter> = {
  q: "",
  status: "all",
  page: 1,
}

const isWord = (value: unknown): value is SearchWord =>
  ["string", "number", "boolean"].includes(typeof value)

export const readText = (value: unknown, max: number) =>
  isWord(value) ? String(value).trim().slice(0, max) : ""

export function readListSearch({
  q,
  status,
  page,
}: Partial<Record<keyof AdminFilter, unknown>>): UrlSearch<AdminFilter> {
  const number = Number(page)
  return {
    q: isWord(q) && typeof q !== "string" ? q : readText(q, 200),
    status: adminStatuses.find((one) => one === status) ?? "all",
    page:
      Number.isSafeInteger(number) && number >= 1 && number <= 100_000
        ? number
        : 1,
  }
}

export const normalizeListSearch = <Search extends { q: SearchWord }>({
  q,
  ...search
}: Search) => ({ ...search, q: readText(q, 200) })
