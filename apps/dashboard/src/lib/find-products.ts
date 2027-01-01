export type ProductOption = {
  id: number
  code: string
  name: string
  categoryName: string
  isPublished: boolean
  isHidden: boolean
}

export const fold = (text: string) =>
  text
    .toLowerCase()
    .replaceAll("đ", "d")
    .normalize("NFD")
    .replaceAll(/\p{Mark}/gu, "")

export function findProducts(products: ProductOption[], search: string) {
  const query = fold(search.trim())
  if (!query) return products.slice(0, 12)
  return products
    .filter((item) =>
      [item.name, item.code, item.categoryName].some((text) =>
        fold(text).includes(query)
      )
    )
    .slice(0, 20)
}
