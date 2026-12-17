// Site-wide facts: names, addresses, phone numbers, navigation, social links.
// Change a value here and it updates everywhere it is used (header, footer, contact page…).

export const site = {
  name: "The Ozarks Film Foundry",
  shortName: "TOFF",
  tagline: "Serving, connecting, building and educating filmmakers across the Ozarks since 2022.",
  description:
    "The Ozarks Film Foundry serves, connects, builds and educates filmmakers across the Ozarks, with classes, a venue you can rent, and the Southwest Missouri Film Office.",
  legalLine: "The Ozarks Film Foundry, a 501(c)(3) nonprofit",

  foundry: {
    name: "The Film Foundry & TOFF",
    street: "1300 W Poplar St",
    cityStateZip: "Springfield, MO 65802",
    phone: "417-397-9808",
    email: "info@ozarksfilmfoundry.org",
  },

  filmOffice: {
    name: "Southwest Missouri Film Office",
    street: "325 Park Central East, Ste 303",
    cityStateZip: "Springfield, MO 65806",
    phone: "417-397-4325",
    email: "contactus@swmfo.org",
  },

  // TODO: replace with the organisation's real profile links.
  social: {
    facebook: "https://facebook.com",
    instagram: "https://instagram.com",
    youtube: "https://youtube.com",
  },
} as const;

/** Main navigation, left to right. `key` is what a page passes as `active` to highlight its item. */
export const mainNav = [
  { key: "events", label: "Programs & Events", href: "/events" },
  { key: "venue", label: "The Venue", href: "/venue" },
  { key: "office", label: "Film Office", href: "/film-office" },
  { key: "involved", label: "Get Involved", href: "/get-involved" },
  { key: "news", label: "News", href: "/news" },
  { key: "about", label: "About", href: "/about" },
  { key: "contact", label: "Contact", href: "/contact" },
] as const;

export type NavKey = (typeof mainNav)[number]["key"] | "none";

/** Footer link columns. */
export const footerNav = [
  {
    title: "Learn & Connect",
    links: [
      { label: "Programs", href: "/programs" },
      { label: "Events calendar", href: "/events" },
      { label: "Filmmakers Showcase", href: "/programs" },
      { label: "Submit an event", href: "/submit" },
    ],
  },
  {
    title: "The Venue",
    links: [
      { label: "Spaces & pricing", href: "/venue" },
      { label: "Book the venue", href: "/venue/book" },
      { label: "Terms of Use", href: "/venue" },
      { label: "Rental Kit", href: "/venue" },
    ],
  },
  {
    title: "Film Office",
    links: [
      { label: "Register a production", href: "/film-office/register" },
      { label: "Permits & fees", href: "/film-office/permits" },
      { label: "Locations & crew", href: "/film-office/locations" },
      { label: "For property owners", href: "/film-office/residents" },
    ],
  },
  {
    title: "The Foundry",
    links: [
      { label: "About us", href: "/about" },
      { label: "Get involved", href: "/get-involved" },
      { label: "Support us", href: "/support" },
      { label: "News", href: "/news" },
      { label: "Contact", href: "/contact" },
    ],
  },
] as const;

export const telHref = (phone: string) => `tel:+1${phone.replace(/\D/g, "")}`;
export const mailHref = (email: string) => `mailto:${email}`;
