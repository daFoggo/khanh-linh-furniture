import { readFileSync } from "node:fs"

import { expect, test } from "vite-plus/test"

function sectionOf(yaml: string, name: string) {
  const match = new RegExp(
    `^${name}:\\n((?:(?:  .*|\\s*#.*|\\s*)\\n)*)`,
    "m"
  ).exec(`${yaml.replace(/\r\n/g, "\n")}\n`)
  return match?.[1] ?? ""
}

function servicesOf(compose: string) {
  const body = sectionOf(compose, "services")
  const entries = body
    .split(/\n(?= {2}[a-z][\w-]*:\n)/)
    .filter((chunk) => /^ {2}[a-z][\w-]*:\n/.test(chunk))
  return new Map(
    entries.map((chunk) => [
      chunk.slice(2, chunk.indexOf(":\n")),
      chunk.replace(/\n+$/, ""),
    ])
  )
}

function memToBytes(value: string) {
  const match = /^(\d+)([mMgG])$/.exec(value.trim())
  if (!match) throw new Error(`unexpected mem_limit: ${value}`)
  const amount = Number(match[1])
  const unit = match[2]?.toLowerCase()
  return amount * (unit === "g" ? 1024 * 1024 * 1024 : 1024 * 1024)
}

function commandOf(block: string) {
  const match = /^ {4}command:\s*(.+)$/m.exec(block)
  return match?.[1] ?? ""
}

function environmentOf(block: string) {
  const match = /^ {4}environment:\n((?: {6}.*\n?)*)/m.exec(`${block}\n`)
  return match?.[1] ?? ""
}

function hasJsonFileLogLimit(compose: string, block: string) {
  if (/^ {4}logging: \*logging$/m.test(block)) {
    const anchor = /^x-logging: &logging\n((?: {2}.*\n?)*)/m.exec(compose)
    const body = anchor?.[1] ?? ""
    return (
      /driver:\s*json-file/.test(body) &&
      /max-size:\s*"?10m"?/.test(body) &&
      /max-file:\s*"?3"?/.test(body)
    )
  }
  const inline = /^ {4}logging:\n((?: {6}.*\n?)*)/m.exec(`${block}\n`)
  const body = inline?.[1] ?? ""
  return (
    /driver:\s*json-file/.test(body) &&
    /max-size:\s*"?10m"?/.test(body) &&
    /max-file:\s*"?3"?/.test(body)
  )
}

test("compose.yaml publishes ports on this machine only", () => {
  const compose = readFileSync("compose.yaml", "utf8")
  const lists = [...compose.matchAll(/^ {4}ports:\n((?: {6}.*\n)+)/gm)]
  const ports = lists.flatMap(([, list = ""]) => list.trim().split(/\n\s*/))
  expect(lists).toHaveLength(compose.match(/\bports\b/g)?.length ?? 0)
  expect(ports.length).toBeGreaterThan(0)
  for (const port of ports) expect(port).toMatch(/^- "127\.0\.0\.1:/)
})

test("deploy/compose.yaml defines hardened, bounded services without ports or env_file", () => {
  const devCompose = readFileSync("compose.yaml", "utf8")
  const devPostgres = /^\s+image:\s*(postgres:\S+)/m.exec(devCompose)?.[1]
  expect(devPostgres).toBeTruthy()

  const compose = readFileSync("deploy/compose.yaml", "utf8").replace(
    /\r\n/g,
    "\n"
  )
  const services = servicesOf(compose)
  expect([...services.keys()]).toEqual([
    "postgres",
    "web",
    "dashboard",
    "cloudflared",
    "ops",
  ])
  expect(compose).not.toMatch(/^\s*ports\s*:/m)
  expect(compose).not.toMatch(/^\s*env_file\s*:/m)

  const postgres = services.get("postgres") ?? ""
  expect(postgres).toMatch(new RegExp(`^ {4}image:\\s*${devPostgres}$`, "m"))
  expect(postgres).toContain("postgres:/var/lib/postgresql")
  expect(postgres).toContain("shared_buffers=128MB")
  expect(postgres).toContain("max_connections=40")
  expect(postgres).toMatch(/^ {4}healthcheck:/m)

  const cloudflared = services.get("cloudflared") ?? ""
  const cfImage = /^ {4}image:\s*(\S+)$/m.exec(cloudflared)?.[1] ?? ""
  expect(cfImage).toMatch(/^cloudflare\/cloudflared:\d{4}\.\d+\.\d+$/)
  expect(cfImage).not.toContain(":latest")
  const cfCommand = commandOf(cloudflared)
  expect(cfCommand).toContain("tunnel")
  expect(cfCommand).toContain("--no-autoupdate")
  expect(cfCommand).toContain("run")
  expect(cfCommand).not.toContain("TUNNEL_TOKEN")
  expect(environmentOf(cloudflared)).toMatch(/^\s+TUNNEL_TOKEN:/m)
  expect(cloudflared).toMatch(/^ {4}profiles:\s*\[[^\]]*\btunnel\b[^\]]*\]$/m)

  const ops = services.get("ops") ?? ""
  expect(ops).toMatch(/^ {4}profiles:\s*\[[^\]]*\bops\b[^\]]*\]$/m)
  expect(ops).not.toMatch(/restart:\s*unless-stopped/)

  const alwaysOn = ["postgres", "web", "dashboard", "cloudflared"]
  const memBytes = new Map<string, number>()
  for (const name of alwaysOn) {
    const block = services.get(name) ?? ""
    expect(block).toMatch(/^ {4}restart:\s*unless-stopped$/m)
    const mem = /^ {4}mem_limit:\s*(\S+)$/m.exec(block)?.[1] ?? ""
    expect(mem).toBeTruthy()
    memBytes.set(name, memToBytes(mem))
    expect(block).toMatch(/^ {4}pids_limit:\s*\d+$/m)
    expect(hasJsonFileLogLimit(compose, block)).toBe(true)
  }

  const totalBytes = [...memBytes.values()].reduce((sum, n) => sum + n, 0)
  expect(totalBytes).toBeLessThanOrEqual(1_500_000_000)

  const dashMem = memBytes.get("dashboard") ?? 0
  for (const [, bytes] of [...memBytes].filter(
    ([name]) => name !== "dashboard"
  )) {
    expect(dashMem).toBeGreaterThan(bytes)
  }

  for (const name of ["web", "dashboard"]) {
    const block = services.get(name) ?? ""
    const env = environmentOf(block)
    const heapMb = Number(/--max-old-space-size=(\d+)/.exec(env)?.[1] ?? 0)
    expect(heapMb).toBeGreaterThan(0)
    expect(heapMb * 1024 * 1024).toBeLessThan(memBytes.get(name) ?? 0)
  }

  for (const name of ["web", "dashboard", "ops"]) {
    const block = services.get(name) ?? ""
    expect(block).toMatch(/^ {4}read_only:\s*true$/m)
    expect(block).toMatch(/^ {4}cap_drop:\s*\[ALL\]$/m)
    expect(block).toMatch(/^ {4}security_opt:\s*\[no-new-privileges:true\]$/m)
  }

  const volumes = sectionOf(compose, "volumes")
  expect(volumes).toMatch(/^ {2}postgres:/m)
  expect(volumes).toMatch(/^ {2}photos:/m)
  const web = services.get("web") ?? ""
  const dashboard = services.get("dashboard") ?? ""
  expect(dashboard).toMatch(/- photos:\/data$|"photos:\/data"/m)
  expect(dashboard).not.toContain("photos:/data:ro")
  expect(web).toContain("photos:/data:ro")

  const temp = Number(
    /^ {4}tmpfs:\s*\["\/tmp:size=(\d+)m,mode=1777"\]$/m.exec(dashboard)?.[1]
  )
  const largestPhoto = 52_000_000 * 4
  expect(temp * 1024 * 1024).toBeGreaterThan(largestPhoto)
})

test("deploy/compose.yaml passes only needed variables to web and dashboard", () => {
  const compose = readFileSync("deploy/compose.yaml", "utf8").replace(
    /\r\n/g,
    "\n"
  )
  const services = servicesOf(compose)
  const shared = [
    "APP_URL",
    "DATABASE_URL",
    "DATA_DIR",
    "CLIENT_IP_HEADER",
    "R2_ACCOUNT_ID",
    "R2_BUCKET",
    "R2_ACCESS_KEY_ID",
    "R2_SECRET_ACCESS_KEY",
    "R2_ENDPOINT",
  ]
  const forbidden = [
    "DATABASE_ADMIN_URL",
    "POSTGRES_PASSWORD",
    "BACKUP_R2_",
    "TUNNEL_TOKEN",
  ]

  for (const name of ["web", "dashboard"]) {
    const block = services.get(name) ?? ""
    const env = environmentOf(block)
    for (const secret of forbidden) expect(block).not.toContain(secret)
    for (const key of shared) {
      expect(env).toMatch(new RegExp(`^ {6}${key}:`, "m"))
    }
    expect(env).toMatch(/^ {6}DATA_DIR:\s*\/data$/m)
    expect(env).toMatch(/^ {6}CLIENT_IP_HEADER:\s*CF-Connecting-IP$/m)
  }

  const web = services.get("web") ?? ""
  expect(web).not.toContain("CUTOUT_")
  const dashEnv = environmentOf(services.get("dashboard") ?? "")
  const webEnv = environmentOf(web)
  for (const name of ["ACCESS_KEY_ID", "SECRET_ACCESS_KEY"]) {
    expect(webEnv).toContain(
      `      R2_${name}: \${R2_${name}:+\${R2_WEB_${name}:?`
    )
    expect(dashEnv).not.toContain("R2_WEB_")
  }
  expect(dashEnv).toMatch(/^ {6}CUTOUT_URL:/m)
  expect(dashEnv).toMatch(/^ {6}CUTOUT_TOKEN:/m)
})
