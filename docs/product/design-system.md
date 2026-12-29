# The look of this product

What the owner decided, and why. The values are in `packages/ui/src/styles/globals.css`; this page names them. Each correction by the owner goes here, and into lint or a test when it can be measured.

## In one line

Plain, basic and coherent: "clean, minimal, modern", and "not makeshift and patched together".

## Decided

| Topic        | Decision                                                                                                                                                                                               |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Color        | White, ink and grey, as in `prototype/design/DESIGN.md`. Blue (`primary`) marks buying and the main action, ink (`inverse`) the chosen item. The site is light only                                    |
| Borders      | Hairlines. At rest nothing has an edge above 1 px or darker than the edge of a field; the gallery measures this. Black is for the focus and for what is chosen                                         |
| Fields       | White, with one thin grey edge. A button inside a field darkens its icon and paints nothing behind it                                                                                                  |
| Sizes        | The steps of the prototype, as [tokens](../ui.md#tokens)                                                                                                                                               |
| Surfaces     | One white surface. No tray, no box in a box, no zebra rows: space groups things, and a hairline parts the rows of a list. A dialog, a sheet and a menu are white too, and only their shadow lifts them |
| Dashboard    | The standard shadcn sidebar on one surface with the content. No header, no footer                                                                                                                      |
| One view     | Each screen fits a window of 1280 x 720 by its design, not by hiding what is too much                                                                                                                  |
| Language     | Vietnamese only, with no control to change it                                                                                                                                                          |
| Controls     | A pointer cursor on everything that can be clicked                                                                                                                                                     |
| Entry pages  | Landing and sign-in stand on the page itself, `Page size="md"`, in the middle of the window, with large text and wide margins. One full-width main action under the text                               |
| The way back | One ghost button with a chevron above the title. Never a link with "«" beside the main action, never "Click here"                                                                                      |
| Forms        | Check early, and say what is wrong and how to correct it                                                                                                                                               |
| Components   | Only shadcn components in the apps, through `packages/ui`                                                                                                                                              |

## References

[hairlineui.com](https://hairlineui.com), [interfaces.dev](https://interfaces.dev) and [loading.dev](https://loading.dev). Study how they wrap and separate groups. Do not copy them.

## Refused

- Pages about the code: "Working examples to build from", "Search, sort and page are in the URL". A page is for the person who opens it.
- Two pages that look the same, as the session page and the role page did. If two pages answer one question, they are one page.
- Decoration that nobody asked for.
- The look of a base taken as it comes. The owner on 2026-12-29, about thick black outlines on "Hủy" and "EN", a grey block behind the eye of the password field and grey trays: it looks "dirty"; make it "clean and as bright as can be". Look at the whole screen, not at one component.
- Wrong corner radii, and controls of different sizes side by side.
- A header and a footer that repeat the same menu.

What was wrong with the first interface, page by page: [old-interface-judged.md](https://github.com/daFoggo/tanstart-kit/blob/600a377/docs/sdlc/2026-12-28-ui-flow/old-interface-judged.md).
