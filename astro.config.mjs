// @ts-check
import { defineConfig } from "astro/config";

// Static site: every page is built to plain HTML. Events and news are read from Wix
// while building, so the site needs a rebuild to pick up new dashboard content.
export default defineConfig({
  site: "https://www.ozarksfilmfoundry.org",
  output: "static",
  image: {
    domains: ["static.wixstatic.com"],
  },
});
