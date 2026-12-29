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
- For several commits at once, the spec lists every changed part of the kit, not only its code: skills, the stages of `ui-flow`, guides, lessons, tests and rules for agents. `git diff --stat <commit in CLAUDE.md>..kit/main` names the files. Say for each part whether it is taken, adapted, left out or put off, and why. What is put off also goes below.

## Still to come

`CLAUDE.md` names `309225e`, but these parts of the commits before it are not here yet, and the command above no longer lists them. They touch `packages/ui`, whose look is our own, so each comes as a change of its own. Read each with `git show <commit> -- <file>`, and remove its line when it is in.

From `8358acb`, forms that create or change something open in a drawer:

- `drawer.tsx` in `packages/ui/src/components`, the forms of the dashboard, and the test `drawer.spec.ts`.
- The lint rule against `Dialog` and `Sheet` in an app, in `tooling/lint-boundaries.ts`, with its test.
- `docs/ui.md`: the section "Open something over the page". The skill `ui-flow` links to it in stage 2, "windows".
- `docs/forms.md`: the drawer in place of the dialog. `docs/product/design-system.md`: the row "Windows".
- `docs/sdlc/lessons.md`: two lessons, on forms that still opened in a plain dialog and on the ways a phone closes a window.

From `ffa96a2`, the boxes that show only in a state:

- `state-boxes.spec.ts` with its helper and `x-ray.css`, in `apps/web/e2e`.
- `packages/ui/src/components`: the spacing in `button.tsx`, `input-group.tsx` and `pagination.tsx`.
- `docs/ui.md`: the section "See the hidden boxes" and its line in the checklist. The skill `ui-flow`: the sentence on the x-ray under Audit.
- `docs/product/design-system.md`: the row "Hidden boxes".
- `docs/sdlc/lessons.md`: the lesson on icon buttons that the measurement skipped, and from `59190bc` the one on padding judged from pictures at rest.
