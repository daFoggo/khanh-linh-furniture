# Plan: Gánh tải

**Goal:** 50 people look at the shop at once, and 95 % of the pages come within a second, shown by a test that anyone can run again.

**Architecture:** first the measurement, then three small changes, then the measurement again. Anything more needs a number that asks for it.

**Spec:** [spec.md](spec.md). Base: the merge of [the hardening](../2027-01-01-va-bao-mat/spec.md).

## Global constraints

- No new dependency and no new service. k6 runs from its Docker image, pinned to a version.
- Nothing that belongs to one visitor, one search or one product is kept.
- The CSP stays as it is.
- A measurement counts only with more than 4 GB of free memory and nothing else running. Write down both.

## Review focus

1. The shared read fails once: the next visitor gets a new try, not the old error.
2. The first read is slow, and 50 people wait for it: one read, 50 answers.
3. Two visitors get the same object: nobody may change it on the way to the page.
4. A visitor types, stops, and types again within 250 ms; or closes the box before the time is up.
5. Cloudflare asks for a photo with a query that it added itself: check that it adds none.

### Task 1: the measurement

Files: `tooling/load/run.sh`, `tooling/load/shop.js`, `docs/operations.md`.

- `bash tooling/load/run.sh <scene> [web] [dashboard] [ops]`, with the scenes `a`, `b`, `c`, `d` and the images as in `tooling/check-deploy.sh`. It uses `deploy/compose.sh` with `KL_PROJECT`, cleans up only its own project, and ends with a code other than 0 when a container died.
- One extra compose file pins the three services to two CPUs, and k6 to others. k6 speaks to web directly, not through Cloudflare.
- `shop.js` reads the addresses of products, kinds and articles from `/sitemap.xml`, so it holds no list.
- Every 2 seconds the script notes CPU and memory of each container.
- Run `a`, `b`, `c` and `d` on the images of the base before any other task. The numbers go to `review.md`.

### Task 2: shared data

Files: new `packages/core/src/request/shared.server.ts` with its test, `apps/web/src/features/shell/server.ts`, `features/home/server.ts`, the sitemap route, the env file of web, the e2e servers.

- `shared<T>(read: () => Promise<T>, seconds: number): () => Promise<T>`. It keeps the promise and the time it ends; a failure removes it. `seconds` of 0 calls `read` each time.
- `read` runs in the context that `AsyncLocalStorage.snapshot()` took when the module loaded. The entry of the server loads it, so that is outside any request.
- Our own function, not the one of Nitro: that one gives no way out of the request, and `packages/core` does not depend on Nitro.
- `SHARED_DATA_SECONDS` is optional, 15 by default, and 0 in the servers of the e2e tests. `deploy/compose.yaml` does not name it.

### Task 3: search and photos

Files: `apps/web/src/features/search/components/search-dialog.tsx`, `apps/web/src/routes/anh.$file.ts` with `lib/serve-photo.server.ts`, their tests.

- The words go to the server 250 ms after the last key. Enter works at once, as now.
- A photo address with a query is 404 before the store is asked, without `Cache-Control`.

### Task 4: measure again, and decide

The same four scenes on the new images. Follow requirement 6 of the spec. Then one light run of scene A with 10 visitors at the demo address, at night.

### Task 5: Cloudflare and the guide

Smart Tiered Cache. In `docs/operations.md`: how to measure, the level reached, and what to do in a flood.

## Who does what

Task 1 is one builder, tasks 2 and 3 another, at the same time. Tasks 4 and 5 are the main agent's.
