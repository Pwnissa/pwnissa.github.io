import { OGImageRoute } from 'astro-og-canvas';
import { getSortedPosts } from '../../lib/posts';
import { ogPages } from '../../consts';

interface OgPageData {
  title: string;
  description: string;
}

// Static pages, from the shared list in consts.ts
const pages: Record<string, OgPageData> = Object.fromEntries(
  ogPages.map((page) => [page.route, { title: page.title, description: page.description }])
);

// Every local blog post gets its own image, keyed by its route
const posts = await getSortedPosts();
for (const post of posts) {
  if (!post.isLocal) continue;
  const cleanPath = post.url.replace(/^\/|\/$/g, '');
  pages[cleanPath] = { title: post.frontmatter.title, description: 'CTF Team' };
}

export const { getStaticPaths, GET } = await OGImageRoute({
  pages: pages,
  getImageOptions: () => ({
    title: ' ',
    description: ' ',
    bgImage: {
      path: './public/logo1-og.png',
      fit: 'none',
      position: 'center',
    },
    bgGradient: [
      [10, 10, 10], // --bg-primary
    ],
    border: {
      color: [217, 173, 41], // --accent-gold
      width: 10,
      side: 'inline-start',
    },
    font: {
      title: {
        color: [255, 255, 255],
        size: 72,
        weight: 'Normal',
        families: ['Inter', 'sans-serif'],
      },
      description: {
        color: [217, 173, 41], // accent-gold
        size: 40,
        weight: 'Normal',
        families: ['Inter', 'sans-serif'],
      },
    },
  }),
});
