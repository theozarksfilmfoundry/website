# The Ozarks Film Foundry website

The website of The Ozarks Film Foundry (TOFF), the Film Foundry venue and the Southwest
Missouri Film Office. Built with [Astro](https://astro.build). Events, news and forms are
managed in the organisation's Wix dashboard.

## Make a change with a coding agent

You don't need to know how to code.

1. Install [Node.js](https://nodejs.org) (version 24 recommended; 22.23.4 at minimum) and get this project from GitHub.
2. Open the project folder in your coding agent (Claude Code, Cursor, Codex, Copilot, …).
3. Say what you want, for example:
   - "Change the phone number for the Film Office."
   - "Add a board member named … to the About page."
   - "Add a page about our summer camp and link it in the footer."
   - "Connect the contact form. Its Wix form ID is …"

The agent reads [AGENTS.md](AGENTS.md), which explains how the project works, and shows you
the result at <http://localhost:4321>.

## Run it yourself

```bash
npm install
npm run dev
```

Other commands: `npm run build` (build the finished site into `dist/`), `npm run check`
(look for mistakes), `npm run wix:check` (show what the site can read from Wix).

There are no accounts, passwords or `.env` files to set up.

## What lives where

| You want to change… | Where |
|---|---|
| Events, tickets, RSVPs | Wix dashboard → Events |
| News posts and newsletters | Wix dashboard → Blog |
| A form's questions or thank-you message | Wix dashboard → Forms & Submissions |
| Words and layout of a page | `src/pages/` |
| Addresses, phone numbers, menus, social links | `src/data/site.ts` |
| Colours and fonts | `src/styles/global.css` |

New events and posts appear on the site the next time it is built and published.

## Still to do

See [docs/wix-setup.md](docs/wix-setup.md): most forms still need to be created in Wix, the
ticket checkout needs the site's address added in Wix, and donations are not connected.
Text in square brackets on the site, like `[Name]`, marks a fact the organisation still needs
to supply.

## Publishing

The site is hosted on GitHub Pages at <https://next.ozarksfilmfoundry.org>.
`.github/workflows/deploy.yml` builds and publishes it on every push to `main`, once a day
(to pick up new Wix events and posts), and on demand from the Actions tab
(**Deploy to GitHub Pages → Run workflow**).

When the site moves to its final address, change `site` in `astro.config.mjs` and the domain
in `public/CNAME`, then update the custom domain in the repository's Settings → Pages.
