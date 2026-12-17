// The one place pages read Wix content from while the site builds.
//
// Events and news posts live in the Wix dashboard. Each function here asks Wix once per build,
// remembers the answer, and never throws: if Wix can't be reached, `ok` is false and the page
// shows a "couldn't load" notice instead of the build failing or the page pretending there is
// nothing on.
//
// Nothing in this file runs in the visitor's browser. Tickets, RSVPs and forms do that
// separately (src/scripts/).
import { fetchEventBySlug, fetchEventsPage } from "../wix/events/events";
import type { EventDetail, EventSummary } from "../wix/events/types";
import { fetchPostBySlug, fetchPosts, fetchRelatedPosts } from "../wix/blog/posts";
import { fetchBlogCategories, fetchTagsByIds } from "../wix/blog/taxonomy";
import type { BlogCategory, BlogTag, PostDetail, PostSummary } from "../wix/blog/types";

export type { EventDetail, EventSummary, PostDetail, PostSummary, BlogCategory, BlogTag };

/** Remember a result for the rest of the build so 60 pages don't ask Wix the same thing 60 times. */
function once<T>(load: () => Promise<T>): () => Promise<T> {
  let cached: Promise<T> | undefined;
  return () => (cached ??= load());
}

function warn(what: string, error: unknown): void {
  console.warn(`\n[wix] Could not load ${what}: ${error instanceof Error ? error.message : String(error)}\n`);
}

// ---------- Events ----------

export interface EventsResult {
  /** false when Wix could not be reached. Show a notice, not "nothing on". */
  ok: boolean;
  /** Happening now or later, soonest first. */
  upcoming: EventSummary[];
  /** Finished, most recent first. */
  past: EventSummary[];
}

export const getEvents = once(async (): Promise<EventsResult> => {
  try {
    const all: EventSummary[] = [];
    for (let offset = 0; ; ) {
      const page = await fetchEventsPage({ status: "all", limit: 100, offset });
      all.push(...page.events);
      offset += page.events.length;
      if (!page.hasMore || page.events.length === 0) break;
    }
    return {
      ok: true,
      upcoming: all.filter((e) => e.status !== "ENDED"),
      past: all.filter((e) => e.status === "ENDED").reverse(),
    };
  } catch (error) {
    warn("events", error);
    return { ok: false, upcoming: [], past: [] };
  }
});

/** One event with its description, location and registration settings; null when Wix has none. */
export async function getEvent(slug: string): Promise<EventDetail | null> {
  try {
    return await fetchEventBySlug(slug);
  } catch (error) {
    warn(`event "${slug}"`, error);
    return null;
  }
}

/** The web address of an event's page. */
export const eventPath = (slug: string): string => `/events/${encodeURIComponent(slug)}`;

/** The pieces of an event's start date for the square date badge, in the event's own time zone. */
export function dateBadge(event: Pick<EventSummary, "startDateIso" | "timeZoneId" | "dateTbd">): { month: string; day: string; weekday: string; year: string; time: string } | null {
  if (event.dateTbd || !event.startDateIso) return null;
  const date = new Date(event.startDateIso);
  if (Number.isNaN(date.getTime())) return null;
  const part = (options: Intl.DateTimeFormatOptions): string => {
    try {
      return new Intl.DateTimeFormat("en-US", { timeZone: event.timeZoneId || "America/Chicago", ...options }).format(date);
    } catch {
      return new Intl.DateTimeFormat("en-US", { timeZone: "America/Chicago", ...options }).format(date);
    }
  };
  return {
    month: part({ month: "short" }),
    day: part({ day: "numeric" }),
    weekday: part({ weekday: "short" }),
    year: part({ year: "numeric" }),
    time: part({ hour: "numeric", minute: "2-digit" }),
  };
}

// ---------- News ----------

export interface NewsResult {
  ok: boolean;
  /** Newest first (pinned posts first, as set in Wix). */
  posts: PostSummary[];
  /** Blog categories that have at least one post, in the order set in Wix. */
  categories: BlogCategory[];
}

export const getNews = once(async (): Promise<NewsResult> => {
  try {
    const posts: PostSummary[] = [];
    let cursor: string | null | undefined;
    do {
      const page = await fetchPosts({ limit: 50, cursor });
      posts.push(...page.posts);
      cursor = page.nextCursor;
    } while (cursor && posts.length < 2000);
    const categories = await fetchBlogCategories({ withPosts: true });
    return { ok: true, posts, categories };
  } catch (error) {
    warn("news posts", error);
    return { ok: false, posts: [], categories: [] };
  }
});

export interface NewsArticle {
  post: PostDetail;
  related: PostSummary[];
  tags: BlogTag[];
}

/** One post with its body, related posts and tags; null when Wix has none. */
export async function getPost(slug: string): Promise<NewsArticle | null> {
  try {
    const post = await fetchPostBySlug(slug);
    const [related, tags] = await Promise.all([fetchRelatedPosts(post, 3).catch(() => []), fetchTagsByIds(post.tagIds).catch(() => [])]);
    return { post, related, tags };
  } catch (error) {
    warn(`post "${slug}"`, error);
    return null;
  }
}

/** The web address of a news post's page. (Wix calls this section "Blog"; this site calls it "News".) */
export const newsPath = (slug: string): string => `/news/${slug.split("/").map(encodeURIComponent).join("/")}`;

/** The name of a post's first category, or "" when it has none. */
export function categoryOf(post: Pick<PostSummary, "categoryIds">, categories: BlogCategory[]): BlogCategory | undefined {
  return categories.find((c) => post.categoryIds.includes(c.id));
}
