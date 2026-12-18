// @ts-check
import { defineConfig } from "astro/config";

// Static site: every page is built to plain HTML. Events and news are read from Wix
// while building, so the site needs a rebuild to pick up new dashboard content.
export default defineConfig({
  site: "https://next.ozarksfilmfoundry.org",
  output: "static",
  image: {
    domains: ["static.wixstatic.com"],
  },
  server: {
    host: '127.0.0.1',
    allowedHosts: [
      'totoro.bearded-ordinal.ts.net'
    ]
  }
});
