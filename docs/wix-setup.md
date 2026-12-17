# Wix setup: what still has to be done in the Wix dashboard

The website reads events, news and forms from the organisation's Wix site
(www.ozarksfilmfoundry.org). Events, news and the newsletter form already work. This page
lists what is left. Each item needs someone who can sign in to the Wix dashboard, or a coding
agent with the Wix MCP connected (see <https://wix.com/headless/skill.md>).

Run `npm run wix:check` at any time to see what the site can read from Wix, including every
form and its ID.

## 1. Allow the website's address for ticket checkout

When someone buys tickets, Wix's checkout sends them back to this website. Wix only does that
for addresses on its allow-list.

Wix dashboard → Settings → Headless Settings → the OAuth app with client ID
`37287c3b-97dd-45d7-864b-da15bbcfd958` → **Allowed redirect domains**: add the domain the new
site is published on (and `localhost:4321` if you want to test checkout on your own computer).

Until this is done, RSVPs and forms work, but paid-ticket checkout will not return to the site.

## 2. Create the forms

Each form below is built in Wix dashboard → Forms & Submissions. The website draws whatever
fields the Wix form has, so you can add, remove or reword fields in Wix at any time without
touching the code. After creating a form, copy its ID (shown by `npm run wix:check`) into
`src/data/forms.ts` in place of `null`. Until then that spot on the site shows an
"email us instead" notice.

The field lists are what the design showed. Treat them as a starting point.

| Key in `forms.ts` | Page | Suggested fields (\* = required) |
|---|---|---|
| `contact` | /contact | Topic\* (single choice: General & membership, Venue booking, Film Office, Press & partnerships) · Name\* · Email\* · Phone · Subject · Message\*. The design routed each topic to a different inbox; in Wix that is an Automation on the form. |
| `bookVenue` | /venue/book | First name\* · Last name\* · Email\* · Phone · Organization or group · Which spaces?\* (multi choice: Studio 1, Large classroom, Small classroom, Podcast room, 2nd floor warehouse, Kitchen access, Tech crew) · Date\* · Start time · End time · What's it for?\* (dropdown: Live music or concert, Comedy or improv, Theatre, Screening or premiere, Workshop, class or panel, Podcast or recording, Private event, Something else) · How many people? · Tell us about it · Will you sell tickets? (Yes / No, it's free or private) · Event liability insurance? (Yes, we have it / Not yet) · We plan to use special effects (checkbox) · I've read the rental contract and Terms of Use\* (checkbox) |
| `submitEvent` | /submit | Event name\* · Date\* · Starts · Price · Venue and address\* · Description\* · Ticket or info link · Event image (file) · Your email\* |
| `submitListing` | /submit | Project title\* · Roles you need\* · Pay (Paid / Volunteer) · Dates and details · Contact email\* |
| `submitFilm` | /submit | Film title\* · Runtime (minutes)\* · Year completed · Screener link\* · Synopsis · Your email\* |
| `joinCrewList` | /submit | Name\* · Departments and roles\* · Credits or reel link · Email\* |
| `speakerAssets` | /submit | Name\* · Short bio\* · Headshot and stills (file, multiple) |
| `registerProduction` | /film-office/register | Four steps in the design. **The production:** Production title\* · Production company\* · Type of production\* (Feature film, Short film, Series or episodic, Documentary, Commercial, Music video, Student project, Something else) · Estimated Missouri spend (Under $50,000; $50,000–$250,000; $250,000–$1 million; Over $1 million) · Logline. **Schedule & places:** Prep starts · Shoot starts\* · Shoot ends\* · Where will you shoot? (Springfield / Greene County, Christian County, Taney County, Stone County, Webster County, Elsewhere in Missouri) · Kinds of locations you need. **What you need:** We can help with (Location scouting, Permits, Road closures & police, Local crew, Extras & casting, Lodging, Studio space at the Foundry, Tax credit questions) · Crew size · Cast size · Trucks & vehicles. **Contacts:** Primary contact\* · Role · Email\* · Phone\* · Certificate of insurance (file) · OK to share our crew calls with the regional crew list (checkbox). Wix multi-step forms are supported. |
| `listProperty` | /film-office/residents | Your name\* · Email\* · Phone · Type of property\* (House, Farm or rural land, Storefront or restaurant, Office or industrial, Church or hall, Something else) · Property address\* · What makes it special? · Photos (file, up to 10) · I own this property\* (checkbox) |
| `volunteer` | not used yet | The design sends volunteers to POINT instead of a form. Use this key if you would rather have a form. |

Set each form's thank-you message in Wix (Form → Settings → Submit message); the site shows it
after a successful submission.

Not supported inside a form on this site: payment fields and appointment (Bookings) fields.

## 3. Things Wix does not cover yet

- **Donations.** The Support page has no payment step. Its button emails the Foundry. When
  there is a real donation page (the design mentions the Community Foundation of the Ozarks),
  put its address on the button in `src/pages/support.astro`.
- **Volunteer and membership sign-up.** The Get Involved page mentions POINT and membership
  tiers but has nowhere real to send people yet. The buttons are marked `TODO` in
  `src/pages/get-involved.astro`.
- **Downloads.** The venue rental documents and the location-agreement DOCX are linked but the
  files do not exist. Put them in `public/` and update the links.

## 4. Publishing new events and posts

The site is built ahead of time. A new event or news post appears on the site the next time
the site is built and published, not the moment you save it in Wix. Ticket availability, RSVPs
and forms are always live.

Once the site has a host, the usual fix is a "deploy hook": a web address the host gives you
that rebuilds the site when called. Wix dashboard → Automations can call it whenever an event
or post is published. A daily scheduled rebuild also works.
