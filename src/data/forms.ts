// Every form on the site is built and edited in the Wix dashboard (Forms & Submissions).
// The site only needs each form's ID: it then draws whatever fields the form has in Wix,
// and submissions land in the Wix dashboard.
//
// To connect a form: create it in Wix, copy its ID, and paste it below in place of `null`.
// Run `npm run wix:check` to list the forms (with IDs) that exist on the Wix site.
// A form left as `null` shows a "contact us by email" notice instead.

export interface SiteForm {
  /** The Wix form ID, or null while the form has not been created in Wix yet. */
  wixFormId: string | null;
  /** Where the "email us instead" fallback points while the form is not connected. */
  fallbackEmail: string;
  /** What the form is for, shown in the fallback notice. */
  purpose: string;
}

const FOUNDRY = "info@ozarksfilmfoundry.org";
const FILM_OFFICE = "contactus@swmfo.org";

export const forms = {
  newsletter: { wixFormId: "a63bd7c0-3e40-46cd-b52b-7d92aa90f816", fallbackEmail: FOUNDRY, purpose: "subscribe to the newsletter" },
  contact: { wixFormId: null, fallbackEmail: FOUNDRY, purpose: "send us a message" },
  bookVenue: { wixFormId: null, fallbackEmail: FOUNDRY, purpose: "request a venue booking" },
  submitEvent: { wixFormId: null, fallbackEmail: FOUNDRY, purpose: "submit a community event" },
  submitListing: { wixFormId: null, fallbackEmail: FOUNDRY, purpose: "post a project or job listing" },
  submitFilm: { wixFormId: null, fallbackEmail: FOUNDRY, purpose: "submit a film to the Filmmakers Showcase" },
  joinCrewList: { wixFormId: null, fallbackEmail: FOUNDRY, purpose: "join the regional crew list" },
  speakerAssets: { wixFormId: null, fallbackEmail: FOUNDRY, purpose: "send your speaker bio and photos" },
  volunteer: { wixFormId: null, fallbackEmail: FOUNDRY, purpose: "sign up to volunteer" },
  registerProduction: { wixFormId: null, fallbackEmail: FILM_OFFICE, purpose: "register a production" },
  listProperty: { wixFormId: null, fallbackEmail: FILM_OFFICE, purpose: "list your property as a filming location" },
} satisfies Record<string, SiteForm>;

export type FormKey = keyof typeof forms;
