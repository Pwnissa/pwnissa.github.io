// Date helpers shared by the Blog listing, the cards, and the article pages.

/** Formats a date for display. The site-wide format is it-IT, e.g. 14/11/2026. */
export function formatDate(date: string | Date): string {
  return new Date(date).toLocaleDateString('it-IT');
}

/** Normalises a date to a YYYY-MM-DD key, the format stored in PostFrontmatter. */
export function toDateKey(date: string | Date): string {
  return new Date(date).toISOString().split('T')[0];
}
