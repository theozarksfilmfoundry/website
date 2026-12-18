# Working on this website

This is the website of The Ozarks Film Foundry (TOFF), built with [Astro](https://astro.build).
The people asking you for changes may not be programmers. Explain what you changed in plain
words, show them the page, and never ask them to edit code themselves.

## Run it

Needs Node.js 22.23.4 or newer (24 recommended). Nothing else: no accounts, no keys, no `.env` file.

```bash
npm install
npm run dev      # http://localhost:4321, updates as you edit
npm run build    # builds the finished site into dist/ (also the way to check nothing is broken)
npm run check    # type-checks the project
npm run wix:check  # shows what the site can read from Wix: events, posts, forms and their IDs
```

Always run `npm run build` before saying a change is done.

## Where things are

| To change… | Edit… |
|---|---|
| Words, sections or layout of a page | the page's file in `src/pages/` (the file path is the web address: `src/pages/venue/book.astro` is `/venue/book`) |
| Organisation name, addresses, phone numbers, emails, social links, menu and footer links | `src/data/site.ts` |
| Which Wix form appears where | `src/data/forms.ts` |
| Colours, fonts, spacing, buttons, shared styles | `src/styles/global.css` (the tokens are at the top) |
| Event and news cards | `src/components/EventCard.astro`, `PostCard.astro` |
| Header, footer, page shell | `src/components/Header.astro`, `Footer.astro`, `src/layouts/Base.astro` |
| Photos and illustrations | `src/assets/photos/`, `src/assets/illustrations/`, `src/assets/brand/` |
| Events, tickets, RSVPs | **Wix dashboard → Events.** Not in this code. |
| News posts and newsletters | **Wix dashboard → Blog.** Not in this code. |
| Form fields, thank-you messages, where submissions go | **Wix dashboard → Forms.** Not in this code. |

`design-reference/` holds the original design (one `.dc.html` file per page, plus
`tokens.json`). Read it when a page should match the design; never import from it or ship it.

## Wix is the back office

Events, news and forms live in the organisation's Wix site. This project reads them with the
public Wix Headless client ID in `src/wix/config.ts`. That ID is not a secret: it only lets a
browser act as an anonymous site visitor, so it is committed on purpose.

- **Events and news are read while the site builds.** A new event or post in Wix appears on
  the site after the next build and deploy.
- **Tickets, RSVPs and form submissions happen live in the visitor's browser**, straight to Wix.
- `src/wix/` is Wix's own data layer, copied from the `wix-headless-templates` skill
  (`https://www.wix.com/skills/headless-templates/`). **Do not edit files in `src/wix/`** except
  `config.ts`. To refresh them, re-copy from the skill. To do something they don't cover, add a
  new function next to them and read the playbook first (`<solution>/INSTRUCTIONS.md` in that
  skill: `events`, `blog`, `forms`).
- `src/wix/sdk.ts` carries one marked `LOCAL CHANGE`: it keeps the visitor token in memory
  while the site builds. Without it every build-time read fails. Keep it when re-copying.
- `src/lib/wix-content.ts` is the only place pages read Wix content from at build time
  (`getEvents`, `getEvent`, `getNews`, `getPost`). It never throws: when Wix can't be reached
  `ok` is false and pages show a notice.
- Browser-side Wix code is in `src/scripts/`: `wix-form.ts` draws every `<WixForm>`,
  `event-registration.ts` draws the Tickets / RSVP box on event pages. Both build DOM with
  `el()` from `dom.ts` (text only, never `innerHTML`).
- Wix calls the news section "Blog" and its links `/blog/…`. This site uses `/news/…`:
  always link with `newsPath(slug)` and `eventPath(slug)` from `wix-content.ts`.
- Ticket checkout returns to `/event-confirmation`. Do not rename that page.
- Changing what is *in* Wix (creating forms, events, posts, installing apps) needs the owner's
  Wix login: use the Wix dashboard, or the Wix MCP/plugin if the person has connected it. See
  `docs/wix-setup.md` and `https://wix.com/headless/skill.md`.

Rules that keep the Wix side honest:

- Never write events, posts, prices, dates or ticket counts into a page. Show what Wix returns,
  or an honest empty state.
- Never hand-build a `<form>` that posts somewhere else. Use `<WixForm form="…" />`.
- Never name a Wix form field in code; the form's fields belong to whoever edits it in Wix.
- Registration and checkout go only through the stores in `src/wix/events/`.

## How pages are written

A page is an `.astro` file: a small script block at the top, then HTML.

```astro
---
import Base from "../layouts/Base.astro";
import PageHead from "../components/PageHead.astro";
import { Image } from "astro:assets";
import stage from "../assets/photos/studio-1-stage.jpg";
---

<Base title="The Venue" description="One or two sentences for search engines." active="venue">
  <PageHead eyebrow="The Venue" title="A stage you can rent" lead="Intro sentence." />
  <section class="sec">
    <div class="wrap g12 items-center">
      <div class="s6 stack gap-4">
        <h2 class="h2">Heading</h2>
        <p class="body">Copy.</p>
        <div class="row"><a class="btn" href="/venue/book">Book the venue</a></div>
      </div>
      <Image class="s6 cover" style="--h: 360px" src={stage} alt="The Studio 1 stage under red and blue light" widths={[480, 800, 1200]} sizes="(min-width: 900px) 600px, 100vw" />
    </div>
  </section>
</Base>
```

Conventions:

- **Layout classes** (all in `global.css`): `.wrap` centres content at 1200px; `.sec` is a
  section's vertical padding; `.g12` is the 12-column grid with children `.s2`–`.s10` (span) and
  `.at2`–`.at9` (start column), which stack into one column on phones; `.cols2/.cols3/.cols4`
  are equal columns that fold down; `.stack` and `.row` are vertical and horizontal flex with
  `gap-1 … gap-16`; `.between` puts a heading left and a link or button right.
- **Type classes**: `.display`, `.h1`, `.h2`, `.h3`, `.eb` (eyebrow), `.bt` (band title),
  `.lead`, `.body`, `.small`, `.mu` (muted). Use real heading tags (`h1`–`h3`) in order, and
  pick the class for the look.
- **Surfaces**: `.onb` (navy band, white text), `.scr` (dark "screening room" theme),
  `.bg-blue-soft`, `.bg-gold-soft`, `.band` (gold title band), `.card`, `.panel`, `.notice`.
- **Colours** come from the CSS variables (`var(--toff-blue)`, `var(--line)`, …), not hex codes.
- **Buttons**: `<a class="btn">` primary, `<a class="btn btn2">` outline. Square corners.
- **Images**: import the file and use `<Image>` from `astro:assets` with real `alt` text.
  `class="cover"` with `style="--h: 300px"` (or `--ar: 4/3`) crops to fill.
- **Every page works on a phone.** Check at 390px wide: nothing wider than the screen, grids
  stacked, tables readable.
- **Accessibility**: one `<h1>` per page, labels on inputs, `aria-label` on icon-only links,
  visible focus, text contrast 4.5:1.
- **Placeholders**: text in square brackets, like `[Author name]`, marks a fact the
  organisation still has to supply. Keep the brackets until someone gives the real value;
  never invent names, prices, statistics or quotes.
- No Tailwind, no React, no UI framework. Small interactions are plain `<script>` or `<details>`.

## Adding a page

1. Create `src/pages/<address>.astro` using the pattern above.
2. Link to it: add it to `mainNav` or `footerNav` in `src/data/site.ts` if it belongs in a menu.
3. `npm run build`, then look at it in the browser at desktop and phone widths.
