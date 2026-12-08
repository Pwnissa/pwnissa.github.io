import type { ImageMetadata } from 'astro';

// Cover images of local posts, keyed by file path. They are imported so the
// build resizes them, instead of the homepage loading the full-size file.
const covers = import.meta.glob<{ default: ImageMetadata }>('/src/content/blog/*/images/cover.*', { eager: true });

/** Returns the processed cover of a local post, or undefined when it has none. */
export function getCover(post: {
  isLocal: boolean;
  id?: string;
  frontmatter: { image?: string };
}): ImageMetadata | undefined {
  if (!post.isLocal || !post.id || !post.frontmatter.image) return undefined;
  const folder = String(post.id).split('/')[0];
  const file = String(post.frontmatter.image).replace(/^\.\//, '');
  return covers[`/src/content/blog/${folder}/${file}`]?.default;
}
