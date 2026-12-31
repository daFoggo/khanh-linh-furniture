import { mutationOptions, queryOptions } from "@tanstack/react-query"

import { readAgain } from "@/lib/read-again"
import {
  createProduct,
  getOldProduct,
  getProduct,
  getProductCategories,
  getProductHistory,
  getProducts,
  publishProduct,
  restoreProduct,
  setProductHidden,
  updateProduct,
  updateProductPrices,
} from "./functions"
import type {
  ProductCreate,
  ProductHidden,
  ProductPricesChange,
  ProductPublish,
  ProductRestore,
  ProductsSearch,
  ProductUpdate,
  ProductVersion,
} from "./schemas"

export const productsQuery = (filter: ProductsSearch) =>
  queryOptions({
    queryKey: ["products", filter],
    queryFn: () => getProducts({ data: filter }),
  })

export const productCategoriesQuery = queryOptions({
  queryKey: ["product-categories"],
  queryFn: () => getProductCategories(),
})

export const productDetailQuery = (id: number) =>
  queryOptions({
    queryKey: ["products", id],
    queryFn: () => getProduct({ data: { id } }),
  })

export const productHistoryQuery = (id: number) =>
  queryOptions({
    queryKey: ["products", id, "history"],
    queryFn: () => getProductHistory({ data: { id } }),
    staleTime: 0,
  })

export const oldProductQuery = ({ id, version }: ProductVersion) =>
  queryOptions({
    queryKey: ["products", id, "history", version],
    queryFn: () => getOldProduct({ data: { id, version } }),
  })

export const createProductMutation = mutationOptions({
  mutationFn: (data: ProductCreate) => createProduct({ data }),
  onSettled: (_data, error, _input, _result, { client }) =>
    readAgain(client, error),
})

export const updateProductMutation = mutationOptions({
  mutationFn: (data: ProductUpdate) => updateProduct({ data }),
  onSettled: (_data, error, _input, _result, { client }) =>
    readAgain(client, error),
})

export const publishProductMutation = mutationOptions({
  mutationFn: (data: ProductPublish) => publishProduct({ data }),
  onSettled: (_data, error, _input, _result, { client }) =>
    readAgain(client, error),
})

export const hideProductMutation = mutationOptions({
  mutationFn: (data: ProductHidden) => setProductHidden({ data }),
  onSettled: (_data, error, _input, _result, { client }) =>
    readAgain(client, error),
})

export const updateProductPricesMutation = mutationOptions({
  mutationFn: (data: ProductPricesChange) => updateProductPrices({ data }),
  onSettled: (_data, error, _input, _result, { client }) =>
    readAgain(client, error),
})

export const restoreProductMutation = mutationOptions({
  mutationFn: (data: ProductRestore) => restoreProduct({ data }),
  onSettled: (_data, error, _input, _result, { client }) =>
    readAgain(client, error),
})
