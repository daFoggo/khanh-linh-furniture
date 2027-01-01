import { spawnSync } from "node:child_process"

import { expect, test } from "vite-plus/test"

test("the rules of deploy/monitor.py", { timeout: 60_000 }, () => {
  const { status, stderr, error } = spawnSync(
    "python3",
    ["tooling/monitor_test.py"],
    { encoding: "utf8", env: { ...process.env, PYTHONUTF8: "1" } }
  )
  expect({ status, stderr, error }).toEqual({
    status: 0,
    stderr: expect.stringMatching(/\nRan \d+ tests/),
    error: undefined,
  })
})
