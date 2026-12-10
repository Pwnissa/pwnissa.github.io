import type { ImageMetadata } from 'astro';
import type { Post } from './posts';

// Cover images of local posts, keyed by file path. They are imported so the
// build resizes them, instead of the homepage loading the full-size file.
const covers = import.meta.glob<{ default: ImageMetadata }>('/src/content/blog/*/images/cover.*', { eager: true });

/** Returns the processed cover of a local post, or undefined when it has none. */
export function getCover(post: Post): ImageMetadata | undefined {
  if (!post.isLocal || !post.id || !post.frontmatter.image) return undefined;
  const folder = post.id.split('/')[0];
  const file = post.frontmatter.image.replace(/^\.\//, '');
  return covers[`/src/content/blog/${folder}/${file}`]?.default;
}
