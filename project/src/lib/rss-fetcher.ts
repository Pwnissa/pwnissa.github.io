// Fetch and parse RSS feeds at build time.
// Only posts tagged with "pwnissa" (in the feed item or via a
// <meta name="pwnissa" content="true"> tag on the post page) are listed.

import type { MemberFeed } from '../data/feeds';

export interface MemberPost {
  title: string;
  link: string;
  pubDate: Date;
  author: string;
  description: string;
  tags: string[];
}

/** A parsed feed item before we know whether it belongs on the blog. */
interface UnverifiedPost extends MemberPost {
  /** True when the item still needs the meta-tag check on the post page. */
  needsMetaCheck: boolean;
}

async function fetchRSSFeed(url: string, memberName: string): Promise<UnverifiedPost[]> {
  try {
    const response = await fetch(url);
    if (!response.ok) {
      console.warn(`Failed to fetch RSS from ${memberName}: ${response.statusText}`);
      return [];
    }

    const text = await response.text();
    return parseRSSFeed(text, memberName);
  } catch (error) {
    console.warn(`Error fetching RSS feed for ${memberName}:`, error);
    return [];
  }
}

async function checkPostForPwnissaMeta(postUrl: string): Promise<boolean> {
  try {
    const response = await fetch(postUrl);
    if (!response.ok) return false;

    const html = await response.text();
    // Check for meta tag: <meta name="pwnissa" content="true">
    return /<meta\s+name=["']pwnissa["']\s+content=["']true["']/i.test(html);
  } catch (error) {
    return false;
  }
}

function parseRSSFeed(xml: string, memberName: string): UnverifiedPost[] {
  const posts: UnverifiedPost[] = [];

  try {
    // Simple regex-based XML parsing for RSS feeds
    // Match each <item> element
    const itemRegex = /<item>([\s\S]*?)<\/item>/g;
    let itemMatch;

    while ((itemMatch = itemRegex.exec(xml)) !== null) {
      const itemContent = itemMatch[1];

      // Extract fields from item
      const titleMatch = itemContent.match(/<title[^>]*>([^<]+)<\/title>/);
      const linkMatch = itemContent.match(/<link[^>]*>([^<]+)<\/link>/);
      const pubDateMatch = itemContent.match(/<pubDate>([^<]+)<\/pubDate>/);
      const descriptionMatch = itemContent.match(/<description[^>]*>[\s\S]*?<!\[CDATA\[([\s\S]*?)\]\]>[\s\S]*?<\/description>/);
      const categoryMatches = itemContent.match(/<category[^>]*>([^<]+)<\/category>/g) || [];

      const title = titleMatch?.[1]?.trim() || 'Untitled';
      const link = linkMatch?.[1]?.trim() || '';
      const pubDate = pubDateMatch?.[1]?.trim() || new Date().toISOString();
      const description = descriptionMatch?.[1]?.trim() || '';
      const categories = categoryMatches.map((cat) => {
        const match = cat.match(/<category[^>]*>([^<]+)<\/category>/);
        return match?.[1]?.trim().toLowerCase() || '';
      });

      // Check if post has pwnissa tag in RSS
      const hasRSSTag = categories.some((cat) => cat.includes('pwnissa')) ||
        title.toLowerCase().includes('[pwnissa]') ||
        description.toLowerCase().includes('pwnissa');

      posts.push({
        title,
        link,
        pubDate: new Date(pubDate),
        author: memberName,
        description: description.substring(0, 200) + (description.length > 200 ? '...' : ''),
        tags: categories.filter((cat) => cat !== 'pwnissa'),
        needsMetaCheck: !hasRSSTag && Boolean(link),
      });
    }
  } catch (error) {
    console.warn(`Error parsing RSS feed for ${memberName}:`, error);
  }

  return posts;
}

export async function fetchAllMemberPosts(memberBlogFeeds: MemberFeed[]): Promise<MemberPost[]> {
  // Fetch all feeds in parallel; a failed feed resolves to an empty list
  const feedItems = await Promise.all(
    memberBlogFeeds.map(async (member) => fetchRSSFeed(member.rssFeed, member.nickname))
  );

  const allPosts: MemberPost[] = [];

  for (const items of feedItems) {
    for (const item of items) {
      // Posts without the RSS tag only pass when the post page has the meta tag
      if (item.needsMetaCheck) {
        const hasMeta = await checkPostForPwnissaMeta(item.link);
        if (!hasMeta) continue;
      }

      const { needsMetaCheck: _needsMetaCheck, ...post } = item;
      allPosts.push(post);
    }
  }

  // Sort by date, newest first
  return allPosts.sort((a, b) => b.pubDate.getTime() - a.pubDate.getTime());
}
