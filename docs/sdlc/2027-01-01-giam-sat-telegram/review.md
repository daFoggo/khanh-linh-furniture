# Review: Bot Telegram báo sự cố

Base: the merge of `va-bao-mat`. The review has not run yet.

Built by: tasks 1 to 3 by one Opus agent, task 4 by a second one, task 5 and the join by the main agent.

## Proof

| Requirement | Status  | Evidence                                  |
| ----------- | ------- | ----------------------------------------- |
| 1 to 12     | NOT RUN | The unit tests pass; the rest comes next. |

## Departures from the spec

- The queue may pass 100 when only messages of requirements 1, 2 and 3 are in it, because those are never dropped.
- `/tatthongbao` sends the messages without a sound, it does not hold them back.
- When Docker itself does not answer, there is one message for it and not one for each service.
- "Máy chủ đã ổn lại" needs three good readings, like the alarm needs three bad ones.
- A registry that stays down is told again after one hour.
- How a container died that runs again is read from `docker events`, because `docker inspect` no longer says it.
