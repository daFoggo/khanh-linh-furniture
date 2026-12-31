const title: unknown = import.meta.env.VITE_APP_TITLE

export const env = {
  VITE_APP_TITLE: typeof title === "string" && title ? title : "Khánh Linh",
}
