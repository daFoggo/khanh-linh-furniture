# Bring a fix of the kit in

This repository started from [tanstart-kit](https://github.com/daFoggo/tanstart-kit) at `e956b43`; [CLAUDE.md](../CLAUDE.md) names the newest commit that has been brought in. Its sign-in, tables and example pages were replaced or removed, so a commit there that touches them does not apply here.

```bash
git remote add kit https://github.com/daFoggo/tanstart-kit.git # once
```

Take the kit's own commits, one at a time:

```bash
git fetch --no-tags kit main
git log --oneline <commit in CLAUDE.md>..kit/main
git cherry-pick -x <commit>
node tooling/check-sdlc.ts range HEAD~1 # no hook reads a clean pick, but CI does
```

- When Git reports a conflict for an old record that you left behind, `git rm` it.
- Most commits carry their own record and pass. One that only edits or cites an old record is refused. Give it a short record of yours, `docs/sdlc/<date>-<slug>/review.md`: name the kit's commit, and copy the rows that the check asks for from the kit's record, `git show kit/main:docs/sdlc/<folder>/review.md`. A row that is not there either you earn: take the code out, see the test fail, and write it down. The record has to be in the same commit: `git add` it, then `git cherry-pick --continue` after a conflict, or `git commit --amend` after a clean pick. A new spec of the kit is refused too: it has no section "Thứ có sẵn đã xem", which only this shop asks for. Write that section into the spec in the same commit, with what was looked at here. Then run the range check again until it is silent: it names missing rows only once there is a record, and the hook does not see them in an amend. In the message, remove an `Sdlc-Review:` line that names a record you do not have.

## Still to come

`CLAUDE.md` names `309225e`, but two parts of the commits before it are not here yet. The command above no longer lists them:

- `8358acb`: forms that create or change something open in a drawer, with the lint rule against `Dialog` and `Sheet` in an app.
- `ffa96a2`: the picture and the test of boxes that show only in a state, in `packages/ui` and `apps/web/e2e`, with the spacing faults they found. Its commit checks and its rule for T3 Code are here.

They wait for the branch `khong-vien`, which rewrites `packages/ui`. Remove a line when its part is in.
