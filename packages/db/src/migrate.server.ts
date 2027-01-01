import { drizzle } from "drizzle-orm/node-postgres"
import { migrate } from "drizzle-orm/node-postgres/migrator"
import { Client, escapeIdentifier, escapeLiteral } from "pg"

export const migrationsFolder = `${import.meta.dirname}/../migrations`

const all = "select, insert, update, delete"
const keep = "select, insert, update"
const grants = {
  user: keep,
  session: "select, insert, delete",
  category: "select",
  product: keep,
  colour: all,
  size: all,
  variant: all,
  photo: "select, insert",
  product_photo: all,
  room: keep,
  room_product: all,
  promotion: keep,
  promotion_product: all,
  faq: keep,
  showroom: keep,
  setting: keep,
  post: keep,
  revision: "select, insert",
  visit: "select, insert",
  visit_day: "select, insert",
  visit_salt: "select, insert, delete",
}

async function withClient<T>(url: string, run: (client: Client) => Promise<T>) {
  const client = new Client({ connectionString: url })
  await client.connect()
  try {
    return await run(client)
  } finally {
    await client.end()
  }
}

export const createAppRole = (adminUrl: string, appUrl: string) =>
  withClient(adminUrl, async (client) => {
    const { username, password } = new URL(appUrl)
    const role = decodeURIComponent(username)
    await client.query("select pg_advisory_lock(1)")
    const { rowCount } = await client.query(
      "select 1 from pg_roles where rolname = $1",
      [role]
    )
    await client.query(
      `${rowCount ? "alter" : "create"} role ${escapeIdentifier(role)} login nosuperuser nocreatedb nocreaterole password ${escapeLiteral(decodeURIComponent(password))}`
    )
  })

export const migrateDb = (
  adminUrl: string,
  appUrl: string,
  folder = migrationsFolder
) =>
  withClient(adminUrl, async (client) => {
    await migrate(drizzle({ client }), { migrationsFolder: folder })
    const role = escapeIdentifier(decodeURIComponent(new URL(appUrl).username))
    await client.query(
      [
        `grant usage on schema public to ${role};`,
        ...Object.entries(grants).map(
          ([table, rights]) =>
            `revoke all on ${escapeIdentifier(table)} from ${role}; grant ${rights} on ${escapeIdentifier(table)} to ${role};`
        ),
      ].join("\n")
    )
  })
