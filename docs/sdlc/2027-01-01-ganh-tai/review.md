# Review: Gánh tải

Base: the merge of `va-bao-mat`. The review has not run yet.

Built by: task 1 by one Sonnet agent, tasks 2 and 3 by a second one, the rest by the main agent.

## Proof

| Requirement      | Status  | Evidence                                                                                                                                       |
| ---------------- | ------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| 3. Shared data   | NOT RUN | Unit tests pass. Queries on the built server, first visit and again within 15 s: home 21 and 3, `/sitemap.xml` 10 and 0, `/danh-muc` 10 and 5. |
| 4. Search        | NOT RUN | `search.spec.ts` passes; the old code sent four requests for the same words.                                                                   |
| 5. Photo address | NOT RUN | Unit tests pass.                                                                                                                               |
| 1, 2, 6, 7 and 8 | NOT RUN | Waits for the measurement.                                                                                                                     |

## Departures from the plan

- The wait of 250 ms is in `features/search/queries.ts`, not in the dialog, because the query already has the signal that ends it.
- What is kept is frozen, so that no page can change what the next visitor gets.
