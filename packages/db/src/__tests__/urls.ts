const at = (user: string, database: string) =>
  `postgres://${user}:development-only@localhost:5432/${database}`

export const adminUrl = (database = "postgres") => at("postgres", database)
export const appUrl = (database = "postgres") => at("khanh_linh_test", database)
