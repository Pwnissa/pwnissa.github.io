// Member blog RSS feeds aggregated into the Blog listing.
//
// A post is picked up when the feed item carries a "pwnissa" tag, or when the
// post page itself contains <meta name="pwnissa" content="true">.
// The feeds are fetched once at build time; only tagged posts are listed.

export interface MemberFeed {
  nickname: string;
  rssFeed: string;
}

// Add more members with RSS feeds here
export const memberBlogFeeds: MemberFeed[] = [
  {
    nickname: "Ub1k",
    rssFeed: "https://blog.davidherm.es/rss.xml",
  },
  {
    nickname: "StealthGuy",
    rssFeed: "https://stealthguy.net/rss.xml",
  },
];
