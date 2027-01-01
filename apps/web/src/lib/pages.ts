export const readPage = (page: unknown) =>
  Number.isSafeInteger(page) && Number(page) > 0 ? Number(page) : 1

export const lastPage = (total: number, size: number) =>
  Math.max(1, Math.ceil(total / size))
