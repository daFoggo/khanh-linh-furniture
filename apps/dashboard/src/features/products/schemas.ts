import {
  adminProductFilterSchema,
  productSchema,
  updateProductPricesSchema,
} from "@workspace/db/product"
import { z } from "zod/mini"

import {
  defaultListSearch,
  readListSearch,
  readText,
  type UrlSearch,
} from "@/lib/list-search"

const id = z.int32().check(z.positive())

export const productsSearchSchema = adminProductFilterSchema
export type ProductsSearch = z.infer<typeof productsSearchSchema>

export const defaultProductsSearch: UrlSearch<ProductsSearch> = {
  ...defaultListSearch,
  category: "",
}

export const readProductsSearch = (
  search: Partial<Record<keyof ProductsSearch, unknown>>
): UrlSearch<ProductsSearch> => ({
  ...readListSearch(search),
  category: readText(search.category, 100),
})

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
