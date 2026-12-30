import { execFileSync, spawnSync } from "node:child_process"
import { existsSync, readFileSync } from "node:fs"

const code = [
  /^(apps|packages)\/[^/]+\/(src|scripts)\//,
  /^(apps\/[^/]+\/)?vite\.config\.ts$/,
  /^(tooling|patches|\.vite-hooks|\.github\/workflows|\.claude\/hooks)\//,
  /^\.claude\/(settings|sdlc)\.json$/,
  /^\.agents\/hooks\.json$/,
]
const unitTest = /(^|\/)__tests__\//
const page = /^apps\/[^/]+\/src\/routes\/(?:.+\/)?[^/_$][^/]*\.tsx$/
const review = /^docs\/sdlc\/[^/]+\/review(?:-[a-z0-9]+)?\.md$/

type Commit = {
  files: string[]
  added: string[]
  message: string
  read: (file: string) => string | undefined
}

const section = (text: string, title: string) =>
  text.split(/^## /m).find((part) => part.startsWith(title)) ?? ""

const pageProblems = (pages: string[], records: string[]) =>
  pages
    .filter(
      (file) => !records.some((text) => section(text, "Screens").includes(file))
    )
    .map(
      (file) =>
        `${file} is a new page and needs a row in \`## Screens\` of its review.md: the file, who opens it and why, beside what it was compared, which differences stay and why.`
    )

function reviewProblems({ files, message }: Commit, records: string[]) {
  const changed = files.filter(
    (file) => code.some((pattern) => pattern.test(file)) && !unitTest.test(file)
  )
  if (
    changed.length === 0 ||
    records.length > 0 ||
    /^Sdlc-Lane: S\s*$/m.test(message)
  )
    return []
  return [
    [
      `${changed[0]} changed without an sdlc review.`,
      "Commit docs/sdlc/<date>-<slug>/review.md with the change, or end the message with one of:",
      "  Sdlc-Review: docs/sdlc/<date>-<slug>/review.md   (a review that is already committed, also when you amend)",
      "  Sdlc-Lane: S   (copy, config, styling or a rename: no new logic)",
    ].join("\n"),
  ]
}

export function problem(commit: Commit): string | undefined {
  const { files, added, message, read } = commit
  if (/^This reverts commit [0-9a-f]{7,}/m.test(message)) return undefined

  const cited = /^Sdlc-Review: (\S+)\s*$/m.exec(message)?.[1] ?? ""
  const records = [...new Set([...files, cited])].filter(
    (file) => review.test(file) && read(file) !== undefined
  )
  const pages = added.filter((file) => page.test(file) && !unitTest.test(file))

  const problems = [
    ...reviewProblems(commit, records),
    ...pageProblems(
      pages,
      records.map((file) => read(file) ?? "")
    ),
  ]
  return problems.length > 0 ? problems.join("\n") : undefined
}

const git = (...args: string[]) =>
  execFileSync("git", args, { encoding: "utf8" })
const names = (text: string) => text.split("\0").filter(Boolean)
const listing = ["--name-only", "--no-renames", "-z"]
const additions = ["--name-only", "--find-renames", "--diff-filter=A", "-z"]
const reader = (tree: string) => (file: string) => {
  const { status, stdout } = spawnSync(
    "git",
    ["cat-file", "blob", `${tree}:${file}`],
    {
      encoding: "utf8",
      maxBuffer: 1e8,
    }
  )
  return status === 0 ? stdout : undefined
}

function checkMessage(file: string) {
  if (existsSync(git("rev-parse", "--git-path", "MERGE_HEAD").trim())) return []
  return [
    problem({
      files: names(git("diff", "--cached", ...listing)),
      added: names(git("diff", "--cached", ...additions)),
      message: readFileSync(file, "utf8"),
      read: reader(""),
    }),
  ]
}

function isActionUpdate(commit: string, files: string[]) {
  return (
    git("show", "--no-patch", "--format=%an", commit).trim() ===
      "dependabot[bot]" &&
    files.every((file) => file.startsWith(".github/workflows/"))
  )
}

function checkRange(base: string) {
  const known = !/^0*$/.test(base)
  if (known && spawnSync("git", ["cat-file", "-e", `${base}^{commit}`]).status)
    return [
      `Commit ${base} is not in this clone, so its range cannot be checked.`,
    ]
  const range = known ? [`${base}..HEAD`] : ["-1", "HEAD"]
  const commits = git("rev-list", "--no-merges", ...range).split("\n")
  return commits.filter(Boolean).map((commit) => {
    const files = names(git("show", "--format=", ...listing, commit))
    if (isActionUpdate(commit, files)) return undefined
    const found = problem({
      files,
      added: names(git("show", "--format=", ...additions, commit)),
      message: git("show", "--no-patch", "--format=%B", commit),
      read: reader(commit),
    })
    return found && `${commit.slice(0, 7)}: ${found}`
  })
}

if (process.argv[1]?.endsWith("check-sdlc.ts")) {
  const [mode, value = ""] = process.argv.slice(2)
  const problems = (
    mode === "message" ? checkMessage(value) : checkRange(value)
  ).filter((found) => found !== undefined)
  for (const found of problems) console.error(found)
  if (problems.length > 0) process.exitCode = 1
}
