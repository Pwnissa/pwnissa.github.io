import { memberBlogFeeds } from '../data/feeds';
import { fetchAllMemberPosts, type MemberPost } from './rss-fetcher';
import { getCollection } from 'astro:content';

export interface PostFrontmatter {
  title: string;
  author: string;
  /** Date as YYYY-MM-DD. */
  date: string;
  tags: string[];
  description?: string;
  image?: string;
}

/** A post written on this site, from the `blog` content collection. */
export interface LocalPost {
  isLocal: true;
  /** Content collection id; also the post's folder name. */
  id: string;
  url: string;
  frontmatter: PostFrontmatter;
}

/** A post imported from a member's RSS feed. */
export interface ExternalPost {
  isLocal: false;
  url: string;
  frontmatter: PostFrontmatter;
}

export type Post = LocalPost | ExternalPost;

export async function getSortedPosts(): Promise<Post[]> {
  // Fetch local blog posts using Content Collections
  const localEntries = await getCollection('blog');

  // Fetch member posts from RSS feeds if feeds are configured
  let memberPosts: MemberPost[] = [];
  if (memberBlogFeeds.length > 0) {
    try {
      memberPosts = await fetchAllMemberPosts(memberBlogFeeds);
    } catch (error) {
      console.warn('Error fetching member posts:', error);
    }
  }

  // Combine all posts, with the date normalised to YYYY-MM-DD
  const allPosts: Post[] = [
    ...localEntries.map((entry): LocalPost => ({
      isLocal: true,
      id: entry.id,
      url: `/blog/${entry.slug}`,
      frontmatter: {
        title: entry.data.title,
        author: entry.data.author,
        date: new Date(entry.data.date).toISOString().split('T')[0],
        tags: entry.data.tags,
        image: entry.data.image,
      },
    })),
    ...memberPosts.map((post): ExternalPost => ({
      isLocal: false,
      url: post.link,
      frontmatter: {
        title: post.title,
        author: post.author,
        date: new Date(post.pubDate).toISOString().split('T')[0],
        tags: post.tags,
        description: post.description,
      },
    })),
  ];

  // Sort by date, newest first
  return allPosts.sort(
    (a, b) => new Date(b.frontmatter.date).getTime() - new Date(a.frontmatter.date).getTime()
  );
}
