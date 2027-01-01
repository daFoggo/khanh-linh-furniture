import { exec } from "node:child_process"
import { mkdtemp, readFile, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { promisify } from "node:util"

const version = "13.9.1"
const categories = ["accessibility", "best-practices", "seo"] as const

type Report = {
  runtimeError?: { message: string }
  categories: Record<
    (typeof categories)[number],
    { score: number | null; auditRefs: { id: string; weight: number }[] }
  >
  audits: Record<string, { title: string; score: number | null }>
}

export async function lighthouse(url: string, chrome: string) {
  const folder = await mkdtemp(join(tmpdir(), "lighthouse-"))
  const file = join(folder, "report.json")
  try {
    await promisify(exec)(
      [
        `pnpm dlx lighthouse@${version} "${url}" --quiet`,
        `--output=json --output-path="${file}"`,
        `--only-categories=${categories.join(",")}`,
        "--throttling-method=provided",
        '--chrome-flags="--headless=new --no-sandbox --disable-gpu"',
      ].join(" "),
      { env: { ...process.env, CHROME_PATH: chrome } }
    )
    const report: Report = JSON.parse(await readFile(file, "utf8"))
    if (report.runtimeError) throw new Error(report.runtimeError.message)
    return {
      scores: Object.fromEntries(
        categories.map((name) => [
          name,
          Math.round((report.categories[name].score ?? 0) * 100),
        ])
      ),
      faults: categories.flatMap((name) =>
        report.categories[name].auditRefs.flatMap(({ id, weight }) => {
          const audit = report.audits[id]
          return weight > 0 && audit && audit.score !== null && audit.score < 1
            ? `${name}: ${id}, ${audit.title}`
            : []
        })
      ),
    }
  } finally {
    await rm(folder, { recursive: true, force: true })
  }
}
