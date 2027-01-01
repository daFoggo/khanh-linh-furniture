# Plan: Chạy production trên VPS

Spec: [spec.md](spec.md). Base: `cc71010`. Cards: `docker-build-strategies`, `docker-compose-patterns`, `docker-destructive-guardrails`.

| #   | Files                                                                             | Done when                                                                                                                                                                              |
| --- | --------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | `deploy/compose.yaml`, `tooling/__tests__/compose.test.ts`                        | the test failed first; no `ports`, limits at most 1.5 GB in all, logs limited, secrets only where needed                                                                               |
| 2   | `Dockerfile`, `.dockerignore`                                                     | the `ops` image holds `deploy/`; the web and dashboard images do not; `check-image.sh` and `check-ops-image.sh` still pass                                                             |
| 3   | `deploy/backup.sh`, `deploy/deploy.sh`, `deploy/install.sh`, systemd units        | `tooling/check-deploy.sh` is green on Linux: first release, no change, next release, broken release goes back, failed migration, manual way back, restore                              |
| 4   | `.github/workflows/ci.yml`: `check-deploy.sh` in job `images`, then job `release` | the workflow parses; `release` needs `check`, runs on a push to `main` only; `ci-scope.ts` runs the image job when `deploy/` or `check-deploy.sh` changes, with a case in its own test |
| 5   | `docs/deploy.md`, `docs/README.md`, `docs/operations.md`, `CLAUDE.md`             | `docs-links.test.ts` is green                                                                                                                                                          |
| 6   | On the VPS: install, first release, tunnel, restart                               | the proof rows of spec 2, 3, 8 and 9                                                                                                                                                   |

Tasks 1 to 4 go to one builder, because each script depends on the others. Task 5 and 6 are the main agent's.
