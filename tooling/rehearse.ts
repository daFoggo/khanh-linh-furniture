import { execFileSync, spawnSync } from "node:child_process"
import { readFileSync, writeFileSync } from "node:fs"
import { join, resolve } from "node:path"

const read = (command: string, args: string[], input?: string) =>
  execFileSync(command, args, {
    encoding: "utf8",
    input,
    stdio: ["pipe", "pipe", "inherit"],
  }).trim()

const git = (...args: string[]) => read("git", args)
const lines = (text: string) => text.split("\n").filter(Boolean)

const suites = [
  { name: "web", specs: "apps/web/e2e/", whole: /^$/ },
  {
    name: "ui",
    specs: "packages/ui/gallery/",
    whole: /^packages\/ui\/(?!.*\/__tests__\/|.*\.(md|spec\.ts)$)/,
  },
]

export function browserRuns(changed: string[], specs: string[]) {
  const runs: string[] = []
  for (const suite of suites) {
    // why: in a container Playwright counts the processors of the whole machine, and a browser for every second one fills the memory of Docker, https://playwright.dev/docs/test-parallel#limit-workers
    const playwright = `pnpm --filter ${suite.name} exec playwright test --workers=3`
    const mine = specs
      .filter((path) => path.startsWith(suite.specs))
      .map((path) => path.slice(suite.specs.length))
    if (mine.length > 0)
      runs.push(`${playwright} ${mine.join(" ")} --repeat-each=3`)
    if (changed.some((path) => suite.whole.test(path))) runs.push(playwright)
  }
  return runs
}

export function readWorkflow(workflow: string) {
  const first = (pattern: RegExp) => pattern.exec(workflow)?.[0] ?? ""
  return {
    browsers: first(/mcr\.microsoft\.com\/playwright:\S+/),
    postgres: first(/postgres:\d\S+/),
    checks: [
      ...first(/^ {2}checks:\n(?: {3,}.*\n|\n)+/m).matchAll(
        /^ {6}- run: (pnpm .+)$/gm
      ),
    ].map(([, command = ""]) => command),
  }
}

const changedSpecs = (base: string) =>
  suites.flatMap(({ specs }) =>
    Array.from(
      read(
        "node",
        `node_modules/@playwright/test/cli.js test --config ${specs}../playwright.config.ts --only-changed=${base} --list --pass-with-no-tests`.split(
          " "
        )
      ).matchAll(/› (\S+\.spec\.ts):/g),
      ([, file = ""]) => `${specs}${file}`
    )
  )

const passedFile = () =>
  join(resolve(git("rev-parse", "--git-common-dir")), "rehearsed")

export function rehearsedTrees() {
  try {
    return lines(readFileSync(passedFile(), "utf8"))
  } catch {
    return []
  }
}

const checkout = `cd /work
git config --global safe.directory /repo
git config --global uploadpack.allowAnySHA1InWant true
git init -q
git fetch -q --depth=1 file:///repo "$HEAD" "$BASE" && git checkout -q "$HEAD" || exit 1
`

export const steps = (commands: string[]) => `failed=0
log=$(mktemp)
step() {
  started=$SECONDS
  if eval "$1" </dev/null >"$log" 2>&1; then echo "ok      $((SECONDS - started)) s  $1"
  else failed=1; echo "FAILED  $((SECONDS - started)) s  $1"; grep -avE '^ +(✓|ok) ' "$log" | tail -n 150; fi
}
${commands.map((command) => `step '${command}'`).join("\n")}
exit $failed
`

if (import.meta.main) {
  const specs = lines(git("ls-files", "*.spec.ts"))
  const named = process.argv.slice(2).flatMap((name) => {
    const found = specs.filter((path) => path.includes(name))
    if (found.length === 0) throw new Error(`No e2e file is named like ${name}`)
    return found
  })
  const head = git("rev-parse", "HEAD")
  const base = git("merge-base", "origin/main", "HEAD")
  const changed = lines(git("diff", "--name-only", "--no-renames", base, head))
  const workflow = readWorkflow(git("show", `${head}:.github/workflows/ci.yml`))
  if (git("status", "--porcelain") !== "")
    console.error("What is not committed is not rehearsed.")
  execFileSync("node", ["tooling/check-sdlc.ts", "range", base], {
    stdio: "inherit",
  })

  const { packageManager } = JSON.parse(git("show", `${head}:package.json`))
  const image = read(
    "docker",
    ["build", "--quiet", "-"],
    `FROM ${workflow.browsers}
RUN apt-get update -q && apt-get install -qy --no-install-recommends python3 && npm install --global ${packageManager}
RUN install -d -o 1001 /store /work /home/rehearse
ENV HOME=/home/rehearse CI=1
USER 1001
`
  )
  // why: the timeout ends a database whose rehearsal was killed, and --rm removes it, https://docs.docker.com/reference/cli/docker/container/run/#rm
  const postgres = read(
    "docker",
    `run --detach --rm --tmpfs /var/lib/postgresql --env POSTGRES_PASSWORD=development-only --env POSTGRES_DB=khanh_linh --entrypoint timeout ${workflow.postgres} 3600 docker-entrypoint.sh postgres`.split(
      " "
    )
  )
  try {
    const { status } = spawnSync(
      "docker",
      [
        "run",
        "--volume",
        `${resolve(git("rev-parse", "--git-common-dir"))}:/repo:ro`,
        ...`--rm --interactive --init --ipc=host --cpus 4 --network container:${postgres} --volume khanh-linh-rehearse-store:/store --env HEAD=${head} --env BASE=${base} ${image} bash -s`.split(
          " "
        ),
      ],
      {
        input: `${checkout}${steps([
          "pnpm install --frozen-lockfile --store-dir /store",
          ...workflow.checks,
          ...browserRuns(changed, [
            ...new Set([...named, ...changedSpecs(base)]),
          ]),
        ])}`,
        stdio: ["pipe", "inherit", "inherit"],
      }
    )
    if (status === 0) {
      const tree = git("rev-parse", `${head}^{tree}`)
      const trees = [...rehearsedTrees().slice(-50), tree]
      writeFileSync(passedFile(), `${trees.join("\n")}\n`)
    }
    process.exitCode = status ?? 1
  } finally {
    read("docker", ["stop", "--time", "1", postgres])
  }
}
