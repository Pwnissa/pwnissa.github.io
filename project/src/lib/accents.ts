// Accent colour for a card, derived from its first tag. These are data
// colours: they may mark a label or a border, never body text.
// If you add a member or pet category, add it to the matching map here
// (and to tags.css only when the tag also appears on article pages).

import type { Member } from '../data/members';
import type { Pet } from '../data/pets';

/** Member tags -> accent. */
export const memberTagAccents: Record<string, string> = {
  web: 'var(--accent-teal)',
  network: 'var(--accent-indigo)',
  misc: 'var(--accent-pink)',
  pwn: 'var(--accent-green)',
  crypto: 'var(--accent-orange)',
  reverse: 'var(--accent-gold)',
  infra: 'rgba(113, 0, 205, 1)',
  bureaucracy: 'rgb(1,28,85)',
  gambling: '#8b00ff',
};

/** Pet tags -> accent. */
export const petTagAccents: Record<string, string> = {
  dog: 'var(--accent-teal)',
  cat: 'var(--accent-pink)',
  bird: 'var(--accent-indigo)',
  reptile: 'var(--accent-green)',
  fish: 'var(--accent-orange)',
  mammal: 'var(--accent-gold)',
  exotic: '#8b00ff',
  'wild-boar': 'var(--accent-orange)',
};

/** The default accent when a tag has no mapped colour. */
const FALLBACK_ACCENT = 'var(--accent-teal)';

/** Looks up the accent for the first tag, falling back to teal. */
export function memberAccent(member: Pick<Member, 'tags'>): string {
  const firstTag = member.tags[0]?.toLowerCase().replace(/\s+/g, '-') ?? '';
  return memberTagAccents[firstTag] || FALLBACK_ACCENT;
}

/** Looks up the accent for the first pet tag, falling back to teal. */
export function petAccent(pet: Pick<Pet, 'tags'>): string {
  const firstTag = pet.tags[0]?.toLowerCase().replace(/\s+/g, '-') ?? '';
  return petTagAccents[firstTag] || FALLBACK_ACCENT;
}
