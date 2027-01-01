# User interface

How to build and change what users see. The skill `ui-flow` holds the order of interface work; this guide holds the facts. [The look of this product](product/design-system.md) says what the owner chose: read it first.

## Where a decision goes

| Decision                                     | Put it in                                                                  |
| -------------------------------------------- | -------------------------------------------------------------------------- |
| A color, a size, a corner                    | a [token](#tokens) in `packages/ui/src/styles/globals.css`                 |
| The font                                     | `packages/ui/src/fonts`. See [Font](#font)                                 |
| The look of a shared control                 | a `variant` or `size` of the component in `packages/ui/src/components`     |
| The look and layout of one screen            | the component in `features/<name>/components`                              |
| Text                                         | [messages](language-and-search.md#write-text)                              |
| Why this product looks and sounds as it does | `docs/product/design-system.md`. Name the tokens, do not copy their values |

## The styles of one app

Each app loads one file, `src/styles.css`. It imports the shared theme and names the folders in which Tailwind looks for classes. `apps/web/src/styles.css` leaves out the components that only the dashboard uses, with one `@source not` for each, so that visitors do not download their styles. When web starts to use such a component, `tooling/__tests__/css-sources.test.ts` fails: delete its line. No other CSS file may exist.

## Tokens

`globals.css` is the only place with values. Tailwind's own scales are the base; a role such as `primary` or `rounded-tile` points to a step of them. Components name roles only. The values come from `prototype/design/src/theme.css`, and `tokens.test.ts` fails when the two differ or a pair of colors is too close.

| Class                                                                                | Use it for                                                                                                                                                                                       |
| ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `bg-primary`, `bg-primary-hover`, `bg-primary-active`                                | buying, and the main action of a page                                                                                                                                                            |
| `bg-inverse`, `text-inverse-foreground`, `text-inverse-muted`                        | a dark surface, and the strong button that does not buy                                                                                                                                          |
| `surface-inverse`                                                                    | a whole surface of ink: its color, its text, and a white focus ring and light grey fills. `bg-inverse` alone hides the ring. Of the buttons, only `default`, `secondary` and `link` show on it   |
| `bg-tone`, `bg-tone-2`, `bg-tone-3`                                                  | the tone of a kind of furniture. A component takes `tone="sky"` and finds the class for its parent in `tones` (`@workspace/ui/lib/tone`). Without a tone they are grey                           |
| `text-title`, `text-heading`, `text-display`                                         | headings. They grow with the screen by themselves, so write no `md:text-…`                                                                                                                       |
| `rounded-tile`, `rounded-card`, `rounded-panel`                                      | a photo of a product, a large box, a drawer or a dialog. Add `corner` for the soft curve. A field and a row are 12 px, a menu 16 px; what is pressed or chosen is round                          |
| `bg-canvas`, `bg-card`                                                               | the ground of a page that has cards, and the card on it                                                                                                                                          |
| `field-box`, `bg-field`, `bg-field-hover`                                            | the fill of a field with all its [states](#states-without-a-border), and the same grey for anything else that answers the mouse. It is ink at 7% and 11%, so it shows on white and on the canvas |
| `control-sm`, `control`, `control-lg` with `rounded-control`                         | the least height of anything to press, and half of it as its corner                                                                                                                              |
| `p-pad`, `p-bleed`, `p-inset`, `p-inset-sm`, `gap-gap`, `h-head`, `mt-top`, `mt-sec` | the spaces of a page, also with `m`, `w` and the like                                                                                                                                            |
| `shape-circle` to `shape-gem`                                                        | the ten cut shapes                                                                                                                                                                               |
| `ease-bouncy`, `ease-springy`                                                        | corners and shapes that move. Colors use `ease-out`                                                                                                                                              |
| `transition-control`                                                                 | the corner and the colors of a control, never its place                                                                                                                                          |
| `short:`, `low:`                                                                     | a window at most 45rem or 32rem high                                                                                                                                                             |
| `chosen:`, `engaged:`                                                                | `chosen` is `aria-current` or `aria-pressed` on the element itself. `engaged` is a link or button around it that is under the mouse, pressed, focused or chosen                                  |
| `tick`                                                                               | the check mark of a chosen chip, in the color of its text                                                                                                                                        |
| `slashed`                                                                            | a line across what cannot be chosen                                                                                                                                                              |

- A new `--text-…`, `--radius-…` or `--spacing-…` changes how `cn` merges classes. Run `pnpm --filter ui tables`; a test says so when you forget. Take `cn` from `@workspace/ui/lib/utils`: the one in the package `cn` drops `text-title` beside a color.
- `data-density` on `<body>` sets the three heights: `comfortable` is 44, 48 and 56 px, `compact` is 32, 40 and 48 px and becomes comfortable on a touch screen.
- The site is light only. Keep the line `@custom-variant dark` in `globals.css`: without it the `dark:` classes of shadcn follow the visitor's device, and the page turns half dark. `light-only.spec.ts` checks this.
- `--spacing` is 4 px, not 0.25rem: with text at 200% the text grows and the margins do not.

## Font

Allo, one variable file for all text: `packages/ui/src/fonts/Allo-vi.woff2`, 91 KB, weights 400 to 700, its optical sizes kept. It is cut from the file of the prototype to Vietnamese, English and the signs of a price.

- There is no italic and no weight above 700. Import a file before you use one.
- Prices, counts and dates use `tabular-nums`.
- We do not preload it. On a slow 4G connection (1.6 Mbit/s, 150 ms) the first text came after 0.65 s without a preload and 0.70 s with one, on the sign-in page 0.68 s and 0.76 s. Allo itself came 0.3 s later without it. Until then the text stands in Arial or Roboto, stretched to the width of Allo by the `size-adjust` lines of `packages/ui/src/styles/globals.css`. A single line still differs by about 2%, so keep a short text short. Measure those numbers again when the font file changes. `apps/web/e2e/layout-shift.spec.ts` finds it on the widths it opens.
- After a change to the font, run `pnpm --filter ui test:e2e` and look at `ấ ầ ẩ ẫ ế ề ố ₫` in Chrome. A font can hold every letter and still draw it wrong.

## The gallery

`pnpm --filter ui gallery` opens every token and shared component on `http://localhost:5650`. Add a new component there first, with all its states, before a page uses it. `packages/ui/gallery/gallery.spec.ts` measures them in Chromium and in WebKit, the engine of Safari.

## Steps for each kind of work

Every kind ends with [Before you finish](#before-you-finish). A skill with a slash, such as `/viewport-audit` or `/improve-codebase-architecture`, starts only when a person types it: offer it, and go on without it.

### Change a detail

Load the one skill that owns the topic, make the change, and look at it in the browser.

| Topic                                  | Skill                  |
| -------------------------------------- | ---------------------- |
| Surfaces, borders, shadows, icons      | `better-ui`            |
| Spacing, grouping, small screens       | `better-layout`        |
| Text size, weight, wrapping            | `better-typography`    |
| Colors and contrast                    | `better-colors`        |
| Animation                              | `better-motion`        |
| Keyboard, focus, forms, screen readers | `better-accessibility` |
| Wording                                | `better-writing`       |
| Long, missing or odd data              | `break-ui`             |
| Content that jumps                     | `fix-layout-shift`     |
| Touch and phones                       | `mobile-native`        |
| How good products solve it             | `ui-research`          |

### Build a screen

1. Say what the user comes to do, and list the states:
   - to read: normal, empty, failed, no access, very long text; loading when data arrives after the page
   - to write: sending, closed while sending, no answer, refused, and [what to say then](forms.md#show-a-failed-write); [session ended, another person signed in](auth.md#two-people-in-one-browser)
2. Build it with [Add a feature](add-a-feature.md) and the components in `packages/ui`. Add a missing one as described below.
3. Build every state from step 1, also those a design does not show.

### Add or change a shared component

`prototype/` is a picture to look at. Take no HTML, CSS, class name or JavaScript from it; `prototype/no-import` refuses the import. Build on shadcn, edited in place, and stop at the first step that works:

1. a token in `globals.css`
2. a `variant` or a `size` of a component that exists
3. a composition of parts that exist. Only the app knows what the business calls a thing: it puts the icon and the text of a stock state together
4. `pnpm dlx shadcn@latest add <name> -c packages/ui`
5. a primitive of Base UI, with the names and the structure that shadcn would give it
6. new code, for a part that only this shop has and that does almost nothing, such as a price or a cut shape

Never wrap a button in a second button, and keep shadcn's names. When a component collects boolean props, or its parts must share state, load `vercel-composition-patterns`. For step 4, load `shadcn`, use `toast` and not `sonner`, which the security policy blocks, and run `pnpm exec vp check --fix`.

After every step:

- Pass every text it shows, also the one that only a screen reader hears. Some files of shadcn carry English words, such as "Close" or "Loading".
- Check keyboard, focus, name and contrast with `better-accessibility`. shadcn's defaults do not always reach 4.5:1.
- A new file adds its styles to web at once. When only the dashboard uses it, add its [`@source not` line](#the-styles-of-one-app).

Take a new version from shadcn only for a fix, for accessibility, or when Base UI changes its API. `shadcn add` must never write over an edited file, and its `--diff` mixes shadcn's changes with ours. Let git separate them:

1. The first time, make a branch `shadcn` from `main`. Put the untouched originals of our version in it (tanstart-kit added them in `04a554c` and `eb71273`), commit, and merge it into `main` with `git merge -s ours`, so that git knows them and `main` stays as it is.
2. On the branch `shadcn`, run `shadcn add <name> --overwrite` and commit only that.
3. Merge it into a branch of `main`. A conflict is now a line that both sides changed.

### Set the look of a product

1. Choose the direction, then the tokens with `better-colors` and `better-typography`, or apply a preset with `shadcn`.
2. Change them in `globals.css`. Keep shadcn's token names, because its components use them.
3. Write the reasons in `docs/product/design-system.md`.

### Group things

| Use                          | For                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Page`, `PageHeading`        | every screen: `PageHeading` from `@workspace/core` takes the title and at most one sentence as `lead`, then the content. A page of the shop is `size="full"`, as wide as its header                                                                                                                                                                                                                                                                                   |
| `Card`                       | the content of a page on the canvas: a table, a list or a form, one card for each group. No card in a card, and none on a white page                                                                                                                                                                                                                                                                                                                                  |
| `StatePage`                  | a page that is one message: error, not found, no access. Inside a page, use `Empty`                                                                                                                                                                                                                                                                                                                                                                                   |
| `SiteHeader`                 | the top of a page of the shop: `SiteBrand` with a `SiteBrandName`, `NavPanel`, `SiteNav` with `SiteNavLink`, then `SiteHeaderActions` with a `SiteSearchLink`, an icon that is a field from `xl` on. It stays at the top, so the app puts `scroll-pt-head` on `<html>`. `aria-current` marks the open page; `emphasis="accent"` is for the page of lower prices                                                                                                       |
| `NavPanel`                   | a `NavPanelTrigger` with a panel of links under it, also without JavaScript. Leave it out when there is no kind to show                                                                                                                                                                                                                                                                                                                                               |
| `ChoiceGroup`, `Choice`      | the colour or the size of a product. `variant="photo"` is a small photo of the product in that colour, with its name in `VisuallyHidden`; say the chosen name beside the row                                                                                                                                                                                                                                                                                          |
| `ListFoot`                   | the total and the button that end a list. On a phone they stay at the foot of the window along the list                                                                                                                                                                                                                                                                                                                                                               |
| `ShapeNav`                   | kinds or rooms, each a `ShapeNavLink` with a `ShapeNavFigure` and a `ShapeNavLabel`. The default is one row that scrolls, and from `lg` spreads over the page, to go from one to the next; `lg` breaks into rows, to choose the first; `xl` is for the home page. The figure is a product, a word, or with `variant="clip"` a photo of a room                                                                                                                         |
| `Section`                    | one part of a page, named by its `SectionTitle`. `surface="tone"` with a `tone` is a colored block. There is no grey one. `SectionActions` stands beside the title. `SectionChoices` with a `SectionChoice` for each are large names that choose what the section shows                                                                                                                                                                                               |
| `Disclosure`                 | a question that opens its answer, also without JavaScript                                                                                                                                                                                                                                                                                                                                                                                                             |
| `SiteFooter`                 | the foot of a page of the shop: a `SiteFooterGroup` with a `label` for each column, the number to call in a `SiteFooterNumber`, then `SiteFooterEnd` with the brand                                                                                                                                                                                                                                                                                                   |
| `Alert` `variant="notice"`   | one line from edge to edge above the header, such as free delivery                                                                                                                                                                                                                                                                                                                                                                                                    |
| `Button`                     | `default` is blue: buying, or the main action, once on a screen. `inverse` is the strong button that does not buy. `secondary` is second, such as **Hủy**, and a quiet choice that turns to ink when chosen; `white` stands on a colored block; `ghost` stands in a row or a bar; `link` sits in text and takes no spinner                                                                                                                                            |
| `ButtonLink`                 | a link that looks like a button. `aria-current` marks the chosen one: `secondary` with it is a filter                                                                                                                                                                                                                                                                                                                                                                 |
| `ToggleGroup`                | choices of the dashboard that apply at once, `variant="chip"`. It costs 6 KB, so web uses links, or `Button` with `aria-pressed`. `Toggle` `variant="like"` is the heart                                                                                                                                                                                                                                                                                              |
| `Swatch`                     | one color of a product. Put it in a link, button or label: it reads there whether it is chosen or locked. The name of the color stands beside it, or in `VisuallyHidden`                                                                                                                                                                                                                                                                                              |
| `Shape`                      | one of the ten cut shapes. `backdrop` lies behind the content of a parent with `relative isolate`; `clip` cuts a photo. `active` is the shape it takes when `engaged`                                                                                                                                                                                                                                                                                                 |
| `ButtonGroup`                | `spaced` for buttons in a row, `dialog` for the foot of a drawer or a dialog, `footer` for a bar at the foot of a box                                                                                                                                                                                                                                                                                                                                                 |
| `CountBadge`                 | the number on an icon button of 48 px. The button says it in its `aria-label`                                                                                                                                                                                                                                                                                                                                                                                         |
| `Spinner`                    | the ring of ticks in a button that sends; `variant="shapes"` from 40 px up, for a wait of the whole page. Without a `label` a screen reader hears nothing                                                                                                                                                                                                                                                                                                             |
| `Table`                      | facts, one per row, each name a row header, in a `Card`: see Accounts. The name opens the work on the row with a `TableRowButton`. On a phone the other columns move under the name, in a `TableNote`, and the heads are `max-md:sr-only`                                                                                                                                                                                                                             |
| `TextTable`                  | a table inside an article: each row a filled tile. On a phone a wide one scrolls in its own frame and the first column stays                                                                                                                                                                                                                                                                                                                                          |
| `Status`                     | the state of a row: a dot, a ring or a lock with its text. `Badge` is for a label; `variant="burst"` is the large one of a sale, once on a page                                                                                                                                                                                                                                                                                                                       |
| `Select`                     | one of a few values. In a form use `ChoiceField`, which adds the label and the message                                                                                                                                                                                                                                                                                                                                                                                |
| `ItemLinks`, `ItemLink`      | places to go to, one per row: a name, a sentence and an arrow. See Overview                                                                                                                                                                                                                                                                                                                                                                                           |
| `Item`                       | one entry of a list, in an `ItemGroup`: see History. Space parts the entries                                                                                                                                                                                                                                                                                                                                                                                          |
| `ResponsiveDrawer`, `Drawer` | a `DrawerHeader`, a `DrawerBody`, a `DrawerFooter`. Only the body scrolls. On a screen under 20 rem high, or when the keyboard leaves no room for a field, the whole drawer does. `size="lg"` is wider at the side of the page. `Drawer` alone is for one fixed side, such as the menu of the dashboard                                                                                                                                                               |
| `NativeSelect`               | the browser's own list, for a page that must also work without JavaScript, such as the order of the catalogue. In the dashboard use `Select`                                                                                                                                                                                                                                                                                                                          |
| `Pagination`                 | the pages of a list: every link has an address, and the app passes the names. A page that is not there is locked, never gone, so the row keeps its place                                                                                                                                                                                                                                                                                                              |
| `Feature`                    | one thing in a block of its own: `tone` is a colored block with a product or a number in it, a `Photo` in its `FeatureMedia` fills it, and `plain` stands on the page with an icon on a shape. `split` puts a white `FeaturePanel` beside a product. The `FeatureLink` in its title covers the whole block. A `FeatureFigure` holds an icon, a `FeatureAmount`, or as a `stamp` a few words over a photo. `FeatureRow` puts some side by side, and scrolls on a phone |

A button never has a fixed height: a long label breaks into lines and the button grows. Do not add `h-*`, `whitespace-nowrap` or an own color to one.

### Open something over the page

| Use                | For                                                                                                                                                            |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ResponsiveDrawer` | a form that creates or changes something, or the details of one row. It comes from the bottom of a phone and from the right side of a window of 48 rem or more |
| `AlertDialog`      | a question that needs an answer first, such as "Ẩn câu hỏi này?". It is small and in the middle at every size, and a press outside does not answer it          |
| `Dialog`           | only in the shop, to look and not to fill in: the quick view and the search. On a phone the quick view is a `Drawer`. Lint asks for the reason                 |
| `DropdownMenu`     | actions of one thing                                                                                                                                           |

A form with more than about eight fields, or one that people share as a link, is a page. Lint refuses `Dialog` and `Sheet` in an app.

In the dashboard use `WorkDrawer` and `ConfirmDialog`, which keep typed text and hold the window while it sends: [in a drawer](forms.md#in-a-drawer). A finger that opens a drawer gets no keyboard until it taps a field; a mouse or a keyboard gets the first field.

### States without a border

Nothing at rest has a line or a shadow, so a state must show in another way. **Each state differs from rest in two ways, and one of them is not a color.** There are two exceptions: under the mouse one step of the fill is enough, because the pointer is there; what is locked only turns pale, and the app says why beside it when it knows. A row never has a bar, a stripe or a line at its side.

| Part                                | Mouse                                                                  | Keyboard                                                                     | Open or chosen                                                                                            | Wrong                                                          | Locked                                                                                                     |
| ----------------------------------- | ---------------------------------------------------------------------- | ---------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Field, `Select`, `InputGroup`       | `field-hover`                                                          | white, a line of 2 px inside the edge                                        | like the keyboard                                                                                         | pale red, and a message with an icon under it; the line is red | paler, quiet text                                                                                          |
| `Button`                            | darker                                                                 | a ring outside                                                               | corner of 8 px while pressed; `secondary` turns to ink with a tick                                        |                                                                | pale, and the pointer that forbids. While it sends it keeps its color, with a spinner, and does not answer |
| Icon button                         | a round fill                                                           | a ring outside                                                               | a link to the open page: ink, still round; a button with an open menu: corner of 8 px, and the fill stays |                                                                | pale                                                                                                       |
| Chip                                | darker                                                                 | a ring outside                                                               | ink, with a tick                                                                                          |                                                                | pale                                                                                                       |
| Link of the sidebar                 | `field`, ink text                                                      | a ring outside                                                               | ink, quite round                                                                                          |                                                                |                                                                                                            |
| Item of a menu or a list            | `field`                                                                | the fill, and a line of 2 px inside the edge                                 | bold, with a tick                                                                                         |                                                                | pale                                                                                                       |
| Row                                 | `field` with a corner of 12 px, only when a click on it does something | the same for any button in it, and a line of 2 px inside the edge on its own | the same while its menu is open                                                                           |                                                                |                                                                                                            |
| `Toggle`, open page of `Pagination` | `field`                                                                | a ring outside                                                               | corner of 8 px; ink and bold                                                                              |                                                                | pale                                                                                                       |

- **A field is never blank.** It holds a hint, an icon, a unit or a value, because [WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast) lets the edge go only then. `placeholder` is required in `TextField` and `TextareaField`: "Ví dụ: …" for data, what to do for a password. It never replaces the label.
- **Only what floats has a shadow, and it is shadcn's own**: `Toast` `shadow-lg`, a menu and a list `shadow-md`, a drawer and a dialog none. Do not draw another one.
- A row that lights up under the mouse promises a click: make its name a `TableRowButton`, which covers the row. "…" stands above it. A row without one stays still.
- An `Alert` in a drawer or a dialog has no fill and no margin at its sides: its icon and its bold line say enough.
- `prefers-contrast: more` gives every card, field, button and layer an edge of 1 px, in `globals.css`. With forced colors a `border border-transparent` becomes the edge, so keep it on a button, a field, a chip and a floating layer. Links in a menu, rows and items of a list need none: their text and the focus say it.
- A focus ring keeps its full color: at half strength it misses 3:1.

`gallery.spec.ts` measures all of this: the lines and the shadows at rest, with each layer open, and what each state changes. The item that Enter takes in a list with a search field has the only line there. A line that must stay, such as the edge of a checkbox, is named with its reason at the end of `packages/ui/gallery/measure.ts`.

## When lint stops you

`pnpm check` runs [Outtrue](https://interfaces.dev/lint-rules). Its message names the class or the prop.

| It says                                                         | Do this                                                                           |
| --------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `no-raw-values`: a hard-coded length or color                   | use the step it names; make a value that returns a token                          |
| `tailwind/no-unknown-classes`: no such class                    | fix the name, or add the token                                                    |
| `tailwind/no-conflicting-classes`: two classes set one property | keep one                                                                          |
| `known-tokens`: the theme has no such color                     | fix the name, or add the token                                                    |
| `semantic-tokens-only`: a palette color such as `red-500`       | use the token for that meaning                                                    |
| `layout-only-classname`: a class restyles a component           | add a variant in `packages/ui`; from the app, pass only size, margin and position |
| `markup/components-only`: a raw control or table                | use the component it names, or add it to `packages/ui`                            |
| `prototype/no-import`: a file of `prototype/`                   | build it from the components in `packages/ui`                                     |
| `wrapped-libraries` or `@base-ui/`: a direct import             | use or add the component in `packages/ui`                                         |
| `icon-button-label`: a button without a name                    | add an `aria-label` from the messages                                             |
| `text-contrast`: text too close to its background               | use the matching `-foreground` token, or change the token                         |

Waive a rule only when it is wrong at that spot: `// oxlint-disable-next-line outtrue/<rule> -- <reason>`. Between JSX elements, write it as `{/* … */}`.

The components in `packages/ui` keep shadcn's own classes, so some of the class rules are off there. `no-raw-values` is on. The list and the folders are in `vite.config.ts`.

## Before you finish

Lint reads classes in the source. It does not see the page. Open it with the `verify-web` skill.

Check the look on a production build: `pnpm --filter web build`, then `pnpm --filter web preview`. The [content security policy](operations.md) is stricter there than in `pnpm dev`, and it can remove styles that a component adds itself.

- [ ] Every state from your list, not only the normal one.
- [ ] From 320 to 1440 px: nothing overflows. The longest text and a very long name still fit.
- [ ] Nothing moves by itself. Add a new page to `apps/web/e2e/layout-shift.spec.ts`, which loads each one at 390 and 1440 px with late fonts and scripts, in Chromium: WebKit reports no shifts. All moves of one load add up to at most 4 px down and 10 px sideways, because columns drift a little when the font comes. On `/login` the content is centred, so it moves by half of what pushes it: a late block of 8 px, or on a wide window a late column of 24 px, passes there. Do not look at the page before its styles are there, as `toBeVisible` does: the chosen shape then turns into place, which no visitor sees. It does not see text that grows without moving a neighbour, nor what moves after a click: try an error at a field, a label that changes and a late answer yourself.
- [ ] Measure the contrast of each text. Lint compares a text color only with a background on the same element.
- [ ] Keyboard only: the focus is visible and moves in reading order.
- [ ] Movement stops when the system asks for reduced motion; fades and spinners may stay. `globals.css` does this for every CSS transition and for the `tw-animate-css` classes. Movement from JavaScript or your own `@keyframes` needs its own check.
- [ ] Controls that need JavaScript are disabled [until the page is ready](forms.md#build-a-form).
- [ ] Headings go down one level at a time. A notice that is not urgent has `role="note"`; shadcn's `Alert` is `role="alert"`.
- [ ] Every shortcut the page shows works.
- [ ] One main action stands out, and things that belong together stand together.
- [ ] The text says what happens. The tab shows the page's own title, from `head` in the route.

## When a skill and this repository disagree

The repository wins. These skills are written for any React project, so expect this:

| The skill suggests                                                                                    | Here                                                                                                    |
| ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| An effect or a timer                                                                                  | CSS, or the event handler. Lint stops both in the apps                                                  |
| `motion/react`                                                                                        | CSS and `tw-animate-css`. `motion` is not installed; adding it is a decision of the product             |
| Exact pixels, shadows or colors                                                                       | the nearest step or a token                                                                             |
| Other names for the color tokens                                                                      | shadcn's names                                                                                          |
| Never disable a submit button, or `aria-disabled` while sending                                       | leave it enabled for wrong input; `disabled` until the page is ready and while sending                  |
| `build-design`: leave out states the design does not draw, or write a missing component in the screen | build every state; add the component to `packages/ui`                                                   |
| Lucide icons, Radix                                                                                   | Tabler icons, Base UI                                                                                   |
| `npx`                                                                                                 | `pnpm dlx`                                                                                              |
| Title Case for headings and buttons                                                                   | only the first word has a capital                                                                       |
| `break-ui`: a switch in the app between demo and worst-case data, and a stop before the fixes         | put worst-case values in e2e tests or the local database; fix, and ask only about a choice of taste     |
| `fix-layout-shift`: its own harness, `npm i`, videos                                                  | `apps/web/e2e/layout-shift.spec.ts`; its catalog of causes and fixes holds                              |
| `mobile-native`: the whole "Baseline" for every app                                                   | only the line that cures a fault you have. `globals.css` has the tap rules, `hover:` is safe on touch   |
| `emil-design-eng`, `improve-animations`, `animation-vocabulary`, `animate-expo`                       | not installed: for motion on the web, use `better-motion`                                               |
| `better-interface`: send a change to `interface-review`; `ui-research`: go on with `/prototype`       | not installed: review the change with `better-interface`; compare with the reference, as `ui-flow` says |
| `ui-research`, `break-ui`: `prototype` for several versions                                           | the pictures beside `prototype/`, as `ui-flow` says                                                     |
| `nuqs` for state in the URL                                                                           | the search params of [the router](data.md#keep-filters-in-the-url)                                      |

## Skills to handle with care

- **`/viewport-audit`** takes long, edits the code it finds at fault, and saves its screenshots outside the repository. It adds an overflow test here; keep it or remove it on purpose. Its script imports `playwright`: this repository has `@playwright/test`.
