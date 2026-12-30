# The look of this product

What the owner decided, and why. The values are in `packages/ui/src/styles/globals.css`; this page names them. Each correction by the owner goes here, and into lint or a test when it can be measured.

## In one line

Plain, basic and coherent: "clean, minimal, modern", and "not makeshift and patched together".

## Decided

| Topic        | Decision                                                                                                                                                                                                                         |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Color        | White, ink and grey, as in `prototype/design/DESIGN.md`. Blue (`primary`) marks buying and the main action, ink (`inverse`) the chosen item. The site is light only                                                              |
| Borders      | None at rest, and none between rows: space and fills part things. Lines are left for a checkbox, a switch, the edge of a photo, the focus and a visitor who asks for more contrast. Never a bar or a stripe at the side of a row |
| Shadows      | None, in any state. A drawer, a dialog, a menu and a toast wear the effect of shadcn as it comes, nothing of our own                                                                                                             |
| Windows      | A form opens in a drawer, from the bottom of a phone and from the right of a wide window. A question with two answers is a small box in the middle. The menu of a phone is a drawer from the left                                |
| States       | [Fill, shape and mark](../ui.md#states-without-a-border), never a color alone                                                                                                                                                    |
| Shape        | The corners of Material on the structure of shadcn: a card 16 to 24 px, a field and a row 12, what is pressed or chosen quite round                                                                                              |
| Fields       | A soft grey fill without an edge, white with a blue line while typing, pale red when wrong. Always a hint inside. A button inside a field darkens its icon and paints nothing behind it                                          |
| Sizes        | The steps of the prototype, as [tokens](../ui.md#tokens)                                                                                                                                                                         |
| Surfaces     | White cards on a very light grey ground, one level only: no tray, no box in a box, no zebra rows. A page of one message and the pages of the shop are white                                                                      |
| Dashboard    | The standard shadcn sidebar on the grey of the page, the open page in ink. The title stands on the ground, the content in a card. No header, no footer                                                                           |
| One view     | Each screen fits a window of 1280 x 720 by its design, not by hiding what is too much                                                                                                                                            |
| Language     | Vietnamese only, with no control to change it                                                                                                                                                                                    |
| Controls     | A pointer cursor on everything that can be clicked, and nothing lights up that does nothing: a row in a list opens its work                                                                                                      |
| Entry pages  | The sign-in stands in the middle of the window, `Page size="md"`, with large text and wide margins. The sign-in form is one card. One full-width main action under the text                                                      |
| The way back | One ghost button with a chevron above the title. Never a link with "«" beside the main action, never "Click here"                                                                                                                |
| Forms        | Check early, and say what is wrong and how to correct it                                                                                                                                                                         |
| Components   | Controls, forms, tables and images come from `packages/ui`; an app may style its own text and layout. When shadcn has one, take it before a plain HTML control: `Select`, not the list of the browser                            |

## References

[hairlineui.com](https://hairlineui.com), [interfaces.dev](https://interfaces.dev) and [loading.dev](https://loading.dev). Study how they wrap and separate groups. Do not copy them.

Two pictures from the owner on 2026-12-29: a dashboard with a very light ground, white cards and the open page in ink; a reading app with a grey search field without an edge and lists without lines.

## Refused

- Pages about the code: "Working examples to build from", "Search, sort and page are in the URL". A page is for the person who opens it.
- Two pages that look the same, as the session page and the role page did. If two pages answer one question, they are one page.
- Decoration that nobody asked for.
- The look of a base taken as it comes. The owner on 2026-12-29, about thick black outlines on "Hủy" and "EN", a grey block behind the eye of the password field and grey trays: it looks "dirty"; make it "clean and as bright as can be". Look at the whole screen, not at one component.
- Lines in place of trays. The owner on 2026-12-29, about the version that followed: forms and tables "look very dirty"; combine shadcn and Material, "clean, no border or less", and "without borders the states need another way to show".
- A black bar at the left of the chosen row: "xấu tởm" (disgusting).
- A shadow of our own. The owner had to say it twice: "t đã bảo no shadow rồi mà, shadow chỉ khi cần cho các cái đặc thù như dialog, sheet,... hoặc thậm chí cũng ko có luôn, giữ nguyên gốc effect của shadcn ấy" (I said no shadow; only where a special part such as a dialog or a sheet needs it, or not even there; keep shadcn's own effect).
- Wrong corner radii, and controls of different sizes side by side.
- A header and a footer that repeat the same menu.

What was wrong with the first interface, page by page: [old-interface-judged.md](https://github.com/daFoggo/tanstart-kit/blob/600a377/docs/sdlc/2026-12-28-ui-flow/old-interface-judged.md).
