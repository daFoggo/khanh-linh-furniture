import {
  adminProductFilterSchema,
  adminProductStatuses,
  productSchema,
  updateProductPricesSchema,
} from "@workspace/db/product"
import { z } from "zod/mini"

const id = z.int32().check(z.positive())

export const productsSearchSchema = adminProductFilterSchema
export type ProductsSearch = z.infer<typeof productsSearchSchema>
type ProductSearchWord = string | number | boolean
export type ProductsUrlSearch = Omit<ProductsSearch, "q"> & {
  q: ProductSearchWord
}

const readText = (value: unknown, max: number) =>
  typeof value === "string" ||
  typeof value === "number" ||
  typeof value === "boolean"
    ? String(value).trim().slice(0, max)
    : ""

export const defaultProductsSearch: ProductsUrlSearch = {
  q: "",
  category: "",
  status: "all",
  page: 1,
}

export function readProductsSearch(
  search: Partial<Record<keyof ProductsSearch, unknown>>
): ProductsUrlSearch {
  const status = adminProductStatuses.find((one) => one === search.status)
  const rawPage = Number(search.page)
  const page =
    Number.isSafeInteger(rawPage) && rawPage >= 1 && rawPage <= 100_000
      ? rawPage
      : 1
  const q: ProductSearchWord =
    typeof search.q === "number" || typeof search.q === "boolean"
      ? search.q
      : typeof search.q === "string"
        ? search.q.trim().slice(0, 200)
        : ""
  return {
    q,
    category: readText(search.category, 100),
    status: status ?? "all",
    page,
  }
}

export function normalizeProductsSearch(
  search: ProductsUrlSearch
): ProductsSearch {
  return {
    ...search,
    q: String(search.q).trim().slice(0, 200),
  }
}

export const productIdSchema = z.object({ id })
export const productVersionSchema = z.object({ id, version: id })
export const productCreateSchema = z.object({
  product: productSchema,
  publish: z.boolean(),
})
export const productUpdateSchema = z.object({
  id,
  version: id,
  product: productSchema,
  publish: z.optional(z.boolean()),
})
export const productHiddenSchema = z.extend(productVersionSchema, {
  isHidden: z.boolean(),
})
export const productRestoreSchema = z.extend(productVersionSchema, { from: id })
export const productPricesChangeSchema = z.extend(productVersionSchema, {
  update: updateProductPricesSchema,
})

export type ProductVersion = z.infer<typeof productVersionSchema>
export type ProductCreate = z.input<typeof productCreateSchema>
export type ProductUpdate = z.input<typeof productUpdateSchema>
export type ProductPublish = z.input<typeof productVersionSchema>
export type ProductHidden = z.input<typeof productHiddenSchema>
export type ProductRestore = z.input<typeof productRestoreSchema>
export type ProductPricesChange = z.input<typeof productPricesChangeSchema>
