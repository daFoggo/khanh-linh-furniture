# Guides

These guides hold for every product built on this base. The reasons for what one product chose, such as its brand color, its typeface or its tone, go in [`docs/product/`](product/design-system.md), beside [what only the owner of the shop can do](product/viec-cua-chu-shop.md). The values stay in the code.

Each fact lives in one guide. The code wins when a guide disagrees with it: fix the guide in the same change.

| To do this                                                                  | Read                                                                | Check with                   |
| --------------------------------------------------------------------------- | ------------------------------------------------------------------- | ---------------------------- |
| Bring a fix of the kit in                                                   | [The kit](kit.md)                                                   | the steps there              |
| Change a table, a price or a photo                                          | [Database and photos](database.md)                                  | `pnpm test`                  |
| Find where code belongs                                                     | [Project structure](project-structure.md)                           | `pnpm check`                 |
| See what a change reaches                                                   | [Project structure](project-structure.md#see-what-a-change-reaches) | `pnpm graph impact <file>`   |
| Add a feature                                                               | [Add a feature](add-a-feature.md)                                   | the steps at its end         |
| Build, change or review what users see                                      | [User interface](ui.md)                                             | the steps for your task      |
| Read, write, filter or stream data                                          | [Data](data.md)                                                     | `pnpm test`, then the page   |
| Build a form, confirm with a toast                                          | [Forms and toasts](forms.md)                                        | `pnpm test:e2e`              |
| Protect data, add an owner, know how a session ends                         | [Sign-in](auth.md)                                                  | `pnpm test:e2e`              |
| Run or extend the second app, link between the apps                         | [Two apps, one sign-in](apps.md)                                    | `pnpm test:e2e`              |
| Read the log, load a script or style, run the Docker image, update packages | [Operations](operations.md)                                         | `pnpm test:e2e`              |
| Release, go back, restore a backup, set up the server                       | [Run it on the server](deploy.md)                                   | `tooling/check-deploy.sh`    |
| Write text, link pages, get a page into search results                      | [Text, addresses and search engines](language-and-search.md)        | `pnpm test`, `pnpm test:e2e` |
| Decide what to test, and run it                                             | [Testing](testing.md)                                               | `pnpm test`, `pnpm test:e2e` |
| Know what lint enforces and what we refused                                 | [Standards](standards.md)                                           | `pnpm check`                 |

For how TanStack itself works, load its own guidance for the installed version: `pnpm exec intent list`, then `pnpm exec intent load <id>`.
