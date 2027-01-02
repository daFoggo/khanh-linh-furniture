import { readFileSync } from "node:fs"

import { expect, test } from "vite-plus/test"

import { needsDeploy, needsImages, scopeOf } from "../ci-scope"

const code = ["docs/ui.md", "apps/web/src/router.tsx"]
const guides = ["docs/ui.md", "CLAUDE.md"]

function scope({
  event = "push",
  changed = code,
  pullRequest = "",
  headTree = "tree",
  green = [],
  lastGreen = "",
  since = [],
}: {
  event?: string
  changed?: string[]
  pullRequest?: string
  headTree?: string
  green?: string[]
  lastGreen?: string
  since?: string[]
}) {
  const answers: Record<string, string> = {
    "commits/new/pulls": pullRequest,
    "git/commits/head": headTree,
    "actions/workflows/ci.yml/runs?branch=a%2Fb&event=pull_request&status=success&per_page=1":
      lastGreen,
  }
  return scopeOf(
    (path) => {
      const [, commit = "", kind = ""] =
        /head_sha=(\w+)&status=success(?:&event=(\w+))?$/.exec(path) ?? []
      return commit
        ? String(
            green.filter((run) => `${run} `.startsWith(`${commit} ${kind}`))
              .length
          )
        : (answers[path] ?? "unknown path")
    },
    {
      event,
      base: "base",
      commit: "new",
      tree: "tree",
      branch: "a/b",
      changed,
      changedSince: (commit) => (commit === lastGreen ? since : code),
    }
  )
}

test.each([
  [
    "a green pull request had the same files",
    { green: ["head pull_request"], pullRequest: "head" },
    "nothing",
  ],
  [
    "a green pull request had other files",
    { green: ["head pull_request"], pullRequest: "head", headTree: "other" },
    "all",
  ],
  ["the pull request was not green", { pullRequest: "head" }, "all"],
  [
    "only another run of its commit was green",
    { green: ["head push"], pullRequest: "head" },
    "all",
  ],
  ["a push without a pull request", { green: ["base push"] }, "all"],
  [
    "a pull request is never a merge",
    {
      event: "pull_request",
      green: ["head pull_request"],
      pullRequest: "head",
    },
    "all",
  ],
  [
    "guides on a green commit",
    { changed: guides, green: ["base push"] },
    "guides",
  ],
  ["guides on a commit that is red or still runs", { changed: guides }, "all"],
  [
    "a file that only looks like a guide",
    { changed: ["docs/ui.mdx"], green: ["base push"] },
    "all",
  ],
  ["no change that git can name", { changed: [], green: ["base push"] }, "all"],
  [
    "guides and records on top of code that was green in the pull request",
    {
      event: "pull_request",
      lastGreen: "green",
      since: [...guides, "docs/sdlc/process.svg"],
    },
    "guides",
  ],
  [
    "code since the pull request was last green",
    { event: "pull_request", lastGreen: "green", since: code },
    "all",
  ],
  [
    "nothing new since the pull request was last green, so somebody asked again",
    { event: "pull_request", lastGreen: "green" },
    "all",
  ],
  [
    "guides in a pull request that never was green",
    { event: "pull_request", since: guides },
    "all",
  ],
  [
    "a push to main never looks at a branch",
    { lastGreen: "green", since: guides },
    "all",
  ],
])("CI tests what is left: %s", (_, push, left) => {
  expect(scope(push)).toBe(left)
})

test.each([
  "Dockerfile",
  "pnpm-lock.yaml",
  "apps/web/package.json",
  "apps/dashboard/vite.config.ts",
  "tooling/check-ops-image.sh",
  ".github/workflows/ci.yml",
  "patches/router.patch",
  "packages/db/src/photos.server.ts",
  "apps/dashboard/src/features/products/photo-upload.ts",
  "packages/core/src/env.server.ts",
  "packages/db/src/env.server.ts",
  "packages/core/src/request/middleware.ts",
  "packages/db/migrations/0001_next.sql",
  "packages/db/src/migrate.server.ts",
  "apps/web/.env.example",
  ".gitignore",
  "tsconfig.json",
  "apps/web/src/server.ts",
  "apps/dashboard/src/start.ts",
  "apps/web/public/robots.txt",
  "apps/web/src/routes/anh.$file.ts",
  "packages/db/scripts/create-owner.ts",
  "packages/db/src/users.server.ts",
  "packages/db/src/sessions.server.ts",
  "deploy/compose.yaml",
  "deploy/deploy.sh",
  "deploy/backup.sh",
  "deploy/compose.sh",
  "deploy/install.sh",
  "tooling/check-deploy.sh",
  "tooling/monitor_test.py",
])("the images are built after a change of %s", (file) => {
  expect(needsImages(() => "1", "base", [...code, file])).toBe(true)
})

test("the images are left out only for other code on a green commit", () => {
  expect(needsImages(() => "1", "base", code)).toBe(false)
  expect(needsImages(() => "0", "base", code)).toBe(true)
  expect(needsImages(() => "1", "base", [])).toBe(true)
})

test.each([
  "deploy/monitor.py",
  "deploy/compose.yaml",
  "tooling/check-deploy.sh",
  "tooling/monitor_test.py",
  "Dockerfile",
  "pnpm-lock.yaml",
  ".github/workflows/ci.yml",
  "packages/db/migrations/0001_next.sql",
  "packages/db/scripts/prune-visits.ts",
  "packages/db/src/visits.server.ts",
  "packages/core/src/request/log.server.ts",
  "packages/db/src/env.server.ts",
  "apps/web/src/server.ts",
  "apps/web/src/routes/api/health.ts",
])(
  "a release is tried after a change of %s, in images that are built",
  (file) => {
    expect(needsDeploy(() => "1", "base", [...code, file])).toBe(true)
  }
)

test("a release is not tried for a change that only the images need", () => {
  expect(needsDeploy(() => "1", "base", ["apps/web/public/robots.txt"])).toBe(
    false
  )
  expect(needsDeploy(() => "0", "base", code)).toBe(true)
  expect(needsDeploy(() => "1", "base", [])).toBe(true)
})

const read = (path: string) =>
  readFileSync(new URL(`../../${path}`, import.meta.url), "utf8")
const workflow = read(".github/workflows/ci.yml")
const jobs = new Map(
  workflow
    .slice(workflow.indexOf("\njobs:\n"))
    .split(/\n {2}(?=[\w-]+:\n)/)
    .slice(1)
    .map((job) => [job.slice(0, job.indexOf(":")), job])
)
const job = (name: string) => jobs.get(name) ?? ""
const imagesOf = (text: string) =>
  [...text.matchAll(/^\s+image: (\S+)/gm)].map(([, image]) => image)

test("the slow jobs of CI ask for the scope, and the records are always read", () => {
  const slow = [...jobs].filter(
    ([name, text]) =>
      name !== "release" &&
      /check-.*image|check-deploy|playwright|test:e2e|web build/.test(text)
  )
  expect(slow.map(([name]) => name)).toEqual([
    "images",
    "deploy",
    "gallery",
    "browsers",
  ])
  for (const [name, text] of slow)
    expect(text).toContain(
      name === "images" || name === "deploy"
        ? `\n    if: needs.scope.outputs.scope == 'all' && needs.scope.outputs.${name} == 'true'\n`
        : "\n    if: needs.scope.outputs.scope == 'all'\n"
    )
  expect(job("checks")).toMatch(
    /^ {4}if: needs\.scope\.outputs\.scope != 'nothing'$/m
  )
  expect(job("scope")).toContain("check-sdlc.ts range")
  expect(job("scope")).not.toContain("if:")
})

test("the job check waits for every other job, and is red when one failed or was cancelled", () => {
  const others = [...jobs.keys()].filter(
    (name) => name !== "check" && name !== "release"
  )
  expect(job("check")).toContain(`needs: [${others.join(", ")}]\n`)
  expect(job("check")).toMatch(/^ {4}if: always\(\)/m)
  expect(job("check")).toContain(
    "- run: exit 1\n        if: contains(needs.*.result, 'failure') || contains(needs.*.result, 'cancelled')\n"
  )
})

test("deploy checks the release, and release builds and publishes safely on main", () => {
  const header = workflow.slice(0, workflow.indexOf("\njobs:\n"))
  expect(header).not.toContain("packages: write")
  for (const [, text] of [...jobs].filter(([name]) => name !== "release")) {
    expect(text).not.toContain("packages: write")
  }

  expect(job("deploy")).toContain("tooling/check-deploy.sh")
  expect(job("images")).toContain("DASHBOARD_ORIGIN=http://dashboard:3000")
  expect(job("images")).toContain('VITE_APP_TITLE="Khánh Linh"')

  const release = job("release")
  expect(release).toMatch(/^ {4}needs: check$/m)
  expect(release).toContain(
    "if: ${{ !cancelled() && github.event_name == 'push' && github.ref == 'refs/heads/main' && needs.check.result == 'success' }}\n"
  )
  expect(release).toMatch(/^ {6}contents: read$/m)
  expect(release).toMatch(/^ {6}packages: write$/m)
  expect(release).toMatch(/^ {6}cancel-in-progress: false$/m)
  expect(release).toContain("DASHBOARD_ORIGIN=http://dashboard:3000")
  expect(release).toContain('VITE_APP_TITLE="Khánh Linh"')
  expect(release).toContain("--provenance=false")
  expect(release).toContain("--sbom=false")
  expect(release).toContain("org.opencontainers.image.revision")
  expect(release).toContain("git/ref/heads/main")
  expect(release).toContain("continue-on-error: true")
})

test.each(["browsers", "gallery"])("the shards of %s are all of it", (name) => {
  const [, list = ""] = /shard: \[([\d, ]+)\]/.exec(job(name)) ?? []
  const shards = list.split(", ")
  expect(shards).toEqual(shards.map((_, i) => String(i + 1)))
  expect(job(name)).toMatch(
    new RegExp(`--shard=\\$\\{\\{ matrix\\.shard \\}\\}/${shards.length}\\b`)
  )
})

test("CI uses the browsers of the installed Playwright and the Postgres of compose.yaml", () => {
  const [, version] =
    /"version": "(.+)"/.exec(
      read("node_modules/@playwright/test/package.json")
    ) ?? []
  const postgres = imagesOf(read("compose.yaml"))
  expect(postgres).toHaveLength(1)
  expect(imagesOf(job("gallery"))).toEqual([
    `mcr.microsoft.com/playwright:v${version}-noble`,
  ])
  expect(imagesOf(job("browsers"))).toEqual(postgres)
  expect(job("browsers")).toContain("container: *playwright\n")
})
