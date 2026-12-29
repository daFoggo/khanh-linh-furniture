import { execFileSync } from "node:child_process"
import { appendFileSync } from "node:fs"

type Read = (path: string, jq: string) => string

const isGreen = (read: Read, commit: string, event = "") =>
  Number(
    read(
      `actions/workflows/ci.yml/runs?head_sha=${commit}&status=success${event && `&event=${event}`}`,
      ".total_count"
    )
  ) > 0

function wasTestedInItsPullRequest(read: Read, commit: string, tree: string) {
  const head = read(`commits/${commit}/pulls`, ".[0].head.sha // empty")
  return (
    head !== "" &&
    read(`git/commits/${head}`, ".tree.sha") === tree &&
    isGreen(read, head, "pull_request")
  )
}

const lastGreenOf = (read: Read, branch: string) =>
  read(
    `actions/workflows/ci.yml/runs?branch=${encodeURIComponent(branch)}&event=pull_request&status=success&per_page=1`,
    ".workflow_runs[0].head_sha // empty"
  )

const areGuides = (changed: string[]) =>
  changed.length > 0 &&
  changed.every((path) => path.endsWith(".md") || path.startsWith("docs/sdlc/"))

export function scopeOf(
  read: Read,
  push: {
    event: string
    base: string
    commit: string
    tree: string
    branch: string
    changed: string[]
    changedSince: (commit: string) => string[]
  }
) {
  if (
    push.event === "push" &&
    wasTestedInItsPullRequest(read, push.commit, push.tree)
  )
    return "nothing"
  if (areGuides(push.changed) && isGreen(read, push.base)) return "guides"
  if (push.event !== "pull_request") return "all"
  const green = lastGreenOf(read, push.branch)
  return green && areGuides(push.changedSince(green)) ? "guides" : "all"
}

const run = (command: string, ...args: string[]) =>
  execFileSync(command, args, { encoding: "utf8" }).trim()

const filesBetween = (from: string, to: string) =>
  run("git", "diff", "--name-only", "--no-renames", from, to)
    .split("\n")
    .filter(Boolean)

if (import.meta.main) {
  const {
    GITHUB_REPOSITORY,
    GITHUB_SHA,
    GITHUB_OUTPUT,
    GITHUB_HEAD_REF = "",
  } = process.env
  const [event, base] = process.argv.slice(2)
  if (!GITHUB_REPOSITORY || !GITHUB_SHA || !GITHUB_OUTPUT || !event || !base)
    throw new Error(
      "Usage, in GitHub Actions: node tooling/ci-scope.ts <event> <base>"
    )
  let scope = "all"
  try {
    scope = scopeOf(
      (path, jq) =>
        run("gh", "api", `repos/${GITHUB_REPOSITORY}/${path}`, "--jq", jq),
      {
        event,
        base,
        commit: GITHUB_SHA,
        tree: run("git", "rev-parse", `${GITHUB_SHA}^{tree}`),
        branch: GITHUB_HEAD_REF,
        changed: filesBetween(base, GITHUB_SHA),
        // why: GITHUB_SHA merges the pull request into main, and ^2 is the pull request alone, https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#pull_request
        changedSince: (commit) => filesBetween(commit, `${GITHUB_SHA}^2`),
      }
    )
  } catch (error) {
    console.error("Could not tell what changed, so everything runs.", error)
  }
  process.stdout.write(`To test: ${scope}\n`)
  appendFileSync(GITHUB_OUTPUT, `scope=${scope}\n`)
}
