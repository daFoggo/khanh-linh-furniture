import { expect, test } from "vite-plus/test"

import { firstFiles } from "../page-weight"

test("counts each file that the first page load asks for, once", () => {
  expect(
    firstFiles(`<link rel="stylesheet" href="/a.css"/>
      <link rel="modulepreload" href="/a.js"/>
      <link rel="icon" href="/favicon.svg"/>
      <link rel="preload" as="font" href="/a.woff2"/>
      <script>import("/later.js")</script>
      <script type="module" async="" src="/a.js"></script>
      <script type="module" src="/b.js"></script>`)
  ).toEqual(["/a.css", "/a.js", "/b.js"])
})
