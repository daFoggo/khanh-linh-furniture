import { createServerFn } from "@tanstack/react-start"
import { requireStaff } from "@workspace/auth/session"

import {
  productCreateSchema,
  productHiddenSchema,
  productIdSchema,
  productPricesChangeSchema,
  productRestoreSchema,
  productsSearchSchema,
  productUpdateSchema,
  productVersionSchema,
} from "./schemas"
import {
  addProduct,
  bringProductBack,
  changeProduct,
  changeProductPrices,
  hideProduct,
  publishDraftProduct,
  readCategories,
  readOldProduct,
  readProductForEdit,
  readProductHistory,
  readProducts,
} from "./server"

export const getProducts = createServerFn({ method: "GET" })
  .middleware([requireStaff])
  .validator(productsSearchSchema)
  .handler(({ data }) => readProducts(data))

export const getProductCategories = createServerFn({ method: "GET" })
  .middleware([requireStaff])
  .handler(() => readCategories())

export const getProduct = createServerFn({ method: "GET" })
  .middleware([requireStaff])
  .validator(productIdSchema)
  .handler(({ data }) => readProductForEdit(data.id))

export const getProductHistory = createServerFn({ method: "GET" })
  .middleware([requireStaff])
  .validator(productIdSchema)
  .handler(({ data }) => readProductHistory(data.id))

export const getOldProduct = createServerFn({ method: "GET" })
  .middleware([requireStaff])
  .validator(productVersionSchema)
  .handler(({ data }) => readOldProduct(data))

export const createProduct = createServerFn({ method: "POST" })
  .middleware([requireStaff])
  .validator(productCreateSchema)
  .handler(({ context, data }) => addProduct(context.user, data))

export const updateProduct = createServerFn({ method: "POST" })
  .middleware([requireStaff])
  .validator(productUpdateSchema)
  .handler(({ context, data }) => changeProduct(context.user, data))

export const publishProduct = createServerFn({ method: "POST" })
  .middleware([requireStaff])
  .validator(productVersionSchema)
  .handler(({ context, data }) => publishDraftProduct(context.user, data))

export const setProductHidden = createServerFn({ method: "POST" })
  .middleware([requireStaff])
  .validator(productHiddenSchema)
  .handler(({ context, data }) => hideProduct(context.user, data))

export const updateProductPrices = createServerFn({ method: "POST" })
  .middleware([requireStaff])
  .validator(productPricesChangeSchema)
  .handler(({ context, data }) => changeProductPrices(context.user, data))

export const restoreProduct = createServerFn({ method: "POST" })
  .middleware([requireStaff])
  .validator(productRestoreSchema)
  .handler(({ context, data }) => bringProductBack(context.user, data))
