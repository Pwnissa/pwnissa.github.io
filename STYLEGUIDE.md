# Pwnissa website styleguide

**Last synced:** 2026-12-10 (fact strips removed) · **Scope:** the redesigned public UI (home, Blog, members, pets, Teaching) · **App:** `project/`

This is the working reference for feature agents. Code is the source of truth for values: `project/src/styles/global.css` owns tokens, `tiles.css` owns the shared patterns, and `bento.css` owns the homepage grid. This document explains how to use them. If you change a token or a shared pattern, update this file in the same commit.

## Quick rules

1. Build pages from `Layout` + `.page-section > .container`. Start from an existing page recipe below.
2. Use the shared tile system. Do not invent new card, button, tag-pill, or page-header styles.
3. Import `tiles.css` on every redesigned page; the homepage also imports `bento.css`.
4. Container is 1240px. Grid gaps are 28 / 24 / 20px. Card padding is 36 / 28 / 24px. Radius is 4px.
5. Inter is for body and UI. JetBrains Mono is for metadata. `PwnissaLogoFont` is only for page titles, tile labels, and stats.
6. Never use en/em dashes (`–`/`—`) in the pixel font: its en dash is a filled square. Use `-`. Never fake bold.
7. Accents label things. They do not colour body text. Use `--tile-accent` for tile headings, links, and borders.
8. Use text links with arrows drawn by `components/Arrow.astro` (`<Arrow />` internal, `<Arrow direction="external" />` external). Do not add filled or full-width buttons, and do not go back to text arrow characters: `↗` is emoji-capable, so iOS draws it with Apple's emoji font, which ignores the CSS colour.
9. Covers use `--cover-ratio: w / h`, `object-fit: cover`, centred, 120–280px tall. Never `contain` or a fixed height.
10. Never add `min-height: 100vh` to a page section. The body flex keeps the footer at the bottom.
11. Respect `prefers-reduced-motion`, pause animation off-screen, and do not break the logo/Pwny easter eggs.
12. The section is **Blog**. A *writeup* is one kind of post. Use **80+** challenges; the 2026/2027 Academy edition is **in progress**.
13. Every image needs `width`/`height` and alt text. Covers are decorative: empty `alt` and an `aria-hidden` wrapper.
14. Verify at 1440, 820 and 390: build passes, no horizontal scroll, no text overflow, images load, footer correct.

## 1. Scope and file map

| File | Owns | Use it for |
| --- | --- | --- |
| `project/src/styles/global.css` | Tokens, fonts, base resets, `.container`, body/footer flex | Global changes only |
| `project/src/styles/tiles.css` | Page scaffolding, tile grids, cards, labels, links, covers, photo tiles, page heroes, topic/edition lists | Nearly all new UI |
| `project/src/styles/bento.css` | Homepage grid areas, breakpoints, README open/close animation | Homepage layout only |
| `project/src/components/home/*` | The six homepage tiles | Homepage content |
| `project/src/components/` | `PostLead`, `PostRow`, `MemberCard`, `PetCard` | Blog listing, members, pets |
| `project/src/consts.ts` | Nav links, social and press links, OG page list | Navbar, Footer, README tile, `/og` images |
| `project/src/data/*.ts` | `members`, `pets`, `feeds` (+ derived `players`) | Members, pets, and Blog aggregation data |
| `project/src/lib/*` | `posts` (Post types, `getSortedPosts`), `covers`, `rss-fetcher`, `dates` (`formatDate`, `toDateKey`), `accents` (tag-to-accent maps) | Blog data, shared helpers |
| `project/src/layouts/Layout.astro` | Navbar, footer, head, global styles | Every page |

**Out of scope.** `/about`, the article body (`blog.css`), `Callout.astro`, `tags.css`, `.cta-button`, `.intro-section`, `.section`, and `.section-content` are legacy. Do not use or extend them for new work. If you touch a legacy page, port it to the page shell and tile components instead of copying old styles.

**Style placement.** Shared patterns go in `tiles.css`. A component may have a scoped `<style>` for its own one-off layout, as the home tiles do. Do not add a new global class from a page or component.

## 2. Design intent

- **Bento, but airy.** Tiles are quiet surfaces: near-black fill, a thin white hairline, 4px corners. Space does the work, not decoration.
- **Professional but personal.** It is a student hacking team. Technical, direct, and a little playful; never corporate or boastful.
- **Hierarchy is deliberate.** On the homepage: the story, the Blog, and Training lead. Members and Teaching are secondary.
- **Accents are labels.** Teal, green, and gold mark sections and categories. They are not backgrounds or body colours.
- **No noise.** No gradients on tiles, no drop shadows, no pills on listing cards, no emoji headings, no "times we won" list, no "how to join" block on the homepage.
- **One idea per tile.** A label, a short body, and one clear exit. If a tile needs a second column of links, it probably belongs on a page of its own.

## 3. Tokens

Defined in `project/src/styles/global.css`:

| Token | Value | Role |
| --- | --- | --- |
| `--bg-primary` | `#0a0a0a` | Page background |
| `--bg-secondary` | `#25282c` | Old surfaces; do not use for new tiles |
| `--text-primary` | `#ffffff` | Headings, names, strong text |
| `--text-secondary` | `#cccccc` | Body, metadata |
| `--accent-blue` | `#080C59` | Tag/data colour only; **never text** |
| `--accent-gold` | `#D9AD29` | Page titles, Pwny accent, visited links |
| `--accent-green` | `#82BF45` | Blog and Training labels |
| `--accent-teal` | `#21A698` | Default accent, links, story/team labels |
| `--accent-orange` | `#F28A2E` | Crypto / fish data colour |
| `--accent-pink` | `#F27EB4` | Misc / cat data colour |
| `--accent-indigo` | `#5B6CFF` | Network / bird data colour; legible on black |
| `--card-bg` | `rgba(255,255,255,.03)` | Legacy card surface |
| `--card-border` | `rgba(255,255,255,.08)` | Legacy hairline |
| `--container-width` | `1240px` | Navbar, footer, all pages |

Tile surface values are local to `.info-card`: fill `rgba(255,255,255,.025)`, border `rgba(255,255,255,.1)`, hover border `color-mix(in srgb, var(--tile-accent) 45%, rgba(255,255,255,.1))`. Inner hairlines are `rgba(255,255,255,.08)`.

Do not add a colour token for a one-off. Use an existing accent, or a data colour already mapped in `lib/accents.ts` (or `tags.css` for article tags).

### Type

| Role | Font | Size | Weight | Colour |
| --- | --- | --- | --- | --- |
| Page title (`h1.page-title`) | PwnissaLogoFont | 2rem (1.5rem ≤992) | 400 | gold |
| Page subtitle | Inter | 1.1rem | 400 | secondary |
| Tagline | Inter | 1.2rem | 500 | teal |
| Tile label (`h2`) | PwnissaLogoFont | 1.25rem | 400 | `--tile-accent` |
| Tile body | Inter | 1rem / 1.65 | 400 | secondary |
| Post title | Inter | 1.3rem / 1.3 | 600 | primary |
| Member/pet name | Inter | 1.25rem / 1.3 | 600 | primary |
| Metadata | JetBrains Mono | .8rem | 400 | secondary |
| Big stat | PwnissaLogoFont | 3.5rem | 400 | accent |
| Edition label (`h3`) | JetBrains Mono | .9rem | 500 | primary |

Global line-height is 1.6. Pixel headings use 1.2, card titles 1.3. Body copy in a wide tile is capped at 65ch; page headers at 64ch; hero copy at 56ch.

### Spacing and shape

| Thing | Desktop | ≤992 | ≤768 |
| --- | --- | --- | --- |
| Page section padding | 140px 0 96px | same | 120px 0 64px |
| Homepage section top padding | 108px (`page-section--home`) | same | 100px |
| Page header bottom margin | 48px | 48px | 32px |
| Bento gap | 28px | 24px | 20px |
| Inner grid gap | 28px (`--4`: 24px) | 24px | 20px (`--3`/`--4`: 16px) |
| Card padding | 36px | 28px | 24px |
| Caption padding | 18px 24px 20px | same | 14px 16px 16px |

Radius: 4px on cards and media. Hairlines: 1px, white at 8–10%. Never use a shadow on a tile.

## 4. Typography rules

### PwnissaLogoFont

- It is a wide display font, roughly 0.85em per character. Short labels only; long words can overflow even at 1.25rem.
- Use it for the page title, tile label, and large stat. Nothing else.
- Always set `font-weight: 400` and `font-synthesis: none`. The font has no real bold; synthetic bold smears it.
- Use a plain hyphen for ranges: `2022-2026`, `16-24`. Do not use `–` or `—`.
- Do not uppercase it with CSS. Set the text as written.
- Test any new label at 390px before committing. If it does not fit, shorten the label rather than shrinking below 1rem.

### Inter and JetBrains Mono

- Inter carries all reading text and UI. Weights used: 400, 500, 600.
- JetBrains Mono is for dates, authors, tags, metadata, and edition labels. Tags on cards are plain text joined with ` · `, not pills.
- Dates are formatted with `formatDate` from `lib/dates.ts` (site-wide `it-IT`). Do not hand-roll `toLocaleDateString` calls in components.

### Headings

- One `h1` per page. On the homepage it is visually hidden (`.sr-only`) inside the logo tile.
- Each tile uses one `h2` label. Subsections inside a tile use `h3`.
- Do not skip levels for visual size. Use the class that matches the role.

### Copy and naming

- The section is **Blog** in the navbar, page title, and homepage tile. "Writeup" describes an individual technical analysis, not the whole section.
- Call to action: **All posts** (not "All writeups").
- Use sentence case for labels and headings, except proper nouns and `README.md`.
- Keep facts current:
  - 80+ challenges on the training platform, never "70+".
  - The 2026/2027 Academy edition is in progress, not in planning.
  - Pwnissa is the official CTF team of the University of Genoa, founded in 2025 after CyberChallenge.IT.
  - Pwny is the mascot; Best Mascot Award at CyberChallenge.IT 2025.
- No boast lists, no ranking tables, no "how to join" section on the homepage.
- Links name their destination ("About Pwnissa Academy", "All posts"), not "click here".

## 5. Layout and breakpoints

The site has three working widths: desktop (>992), tablet (769–992), and phone (≤768). New UI should not introduce another breakpoint without a reason.

### Page shell

```astro
---
import Layout from '../../layouts/Layout.astro';
import '../../styles/tiles.css';
---
<Layout title="Page name | Pwnissa" description="One sentence about the page." pixelFont>

  <div class="page-section">
    <div class="container">
      <header class="page-header">
        <h1 class="page-title">Page name</h1>
        <p class="page-subtitle">One sentence about the page.</p>
      </header>
      <!-- content -->
    </div>
  </div>
</Layout>
```

Adjust relative imports to the page depth. Pass `pixelFont` to `Layout` on every page that renders `page-title` or a tile label with it; the layout injects the preload, so a new page cannot forget it. Do not duplicate the navbar or footer; `Layout` adds them.

### Footer

`body` is a flex column. Content grows; the footer is `flex-shrink: 0`. A short page therefore ends at the viewport, and a long page ends at the footer, with no gap. Do not reintroduce `min-height: 100vh` on `.page-section` or any page wrapper.

### Grids

| Class | Desktop | ≤992 | ≤768 |
| --- | --- | --- | --- |
| `.tile-grid` | 3 columns | 2 columns | 1 column |
| `.tile-grid--2` | 2 columns | 2 columns | 1 column |
| `.tile-grid--3` | 3 columns | 2 columns | 2 columns |
| `.tile-grid--4` | 4 columns | 3 columns | 2 columns |
| `.tile-grid--prose` | inherits | 1 column | 1 column |

Use `--2` for Teaching. Use `--4` for members and `--3` for pets. Add `tile-grid--prose` to a two-column Teaching grid so it becomes a single readable column at tablet width. `.span-2` makes a card span the full row.

### Homepage bento

The homepage is the only place with `bento.css`. The collapsed grid is:

Desktop (3 columns):

```
logo  logo  story
logo  logo  story
team  blog  blog
pwny  pwny  train
```

Tablet (2 columns):

```
logo   story
logo   story
blog   blog
pwny   pwny
train  team
```

Phone (1 column):

```
logo
story
blog
train
team
pwny
```

Rows are `minmax(300px, auto)` twice and `minmax(320px, auto)` twice on desktop, with 28px gaps. The README overlay uses `--readme-inset` (68.22% desktop, 51.54% tablet) to keep the collapsed story column in place. If you add or reorder a tile, update the area map at all three breakpoints and re-measure the README wipe.

The homepage section carries `page-section--home` (styled in `bento.css`): the first row sits one bento gap below the fixed navbar, tighter than the standard `.page-section` headroom the inner pages keep for their page headers.

The team mosaic gives every face `width`/`height` attributes and a square CSS `aspect-ratio` in `MembersTile.astro`, so the carousel cannot resize the tile when it swaps in a photo with a different aspect ratio. Keep both when editing the tile.

Primary hierarchy is story, Blog, Training. Do not add a new primary tile without the user asking for it.

## 6. Components

### 6.1 Card and grid

```astro
<div class="tile-grid tile-grid--2">
  <section class="info-card accent-teal">
    <div class="card-content">
      <h2>Label</h2>
      <p>Short body copy.</p>
      <a href="/members" class="tile-link">Meet the roster <Arrow /></a>
    </div>
  </section>
</div>
```

- `.info-card` is a flex column with a 4px radius, hairline border, and hidden overflow.
- Accent modifiers: `accent-teal` (default), `accent-green`, `accent-gold`. For data-driven cards, set `--tile-accent` inline.
- `.card-content` is the padded body. A final `.tile-link` gets `margin-top: auto`, so it sits at the bottom.
- A card with `span-2` spans the row. Use it for a wide section, then put an `.edition-grid` inside.
- Do not nest cards. If content needs a box inside a tile, use a hairline top border instead.

### 6.2 Tile header and links

```astro
<div class="tile-head">
  <h2>Blog</h2>
  <a href="/blog" class="tile-link">All posts <Arrow /></a>
</div>
```

- `.tile-head` is the label-left, action-right row. It wraps before it overflows.
- `.tile-link` is the only link style inside new UI. It has a 10px gap to the arrow; the arrow moves 4px on hover.
- Internal: `<Arrow />`. External: `<Arrow direction="external" />`, plus `target="_blank" rel="noopener noreferrer"`. The component draws a 1em inline SVG stroked with `currentColor`, so every platform shows the same arrow and it always takes the accent colour (text arrows break on iOS: `↗` falls into Apple's emoji font, which ignores CSS colour, and the forced text glyph is a thin sliver).
- An icon-only link needs an `aria-label`. An external icon inside a longer title needs an `.sr-only` explanation.
- A link that toggles content is a `<button class="tile-link">`, not an `<a>`. Reset its background and border in the component.

### 6.3 Cover band

```astro
<div class="tile-cover" style={`--cover-ratio: ${cover.width} / ${cover.height};`} aria-hidden="true">
  <Image src={cover} width={1200} alt="" loading="lazy" decoding="async" />
</div>
```

- Always pass the real image ratio. The band uses it, with a 120px minimum and 280px maximum.
- The image fills the band with `object-fit: cover` and `object-position: center`. If the cover fits within the 120–280px band it is shown in full; otherwise the crop is centred.
- Never use `contain`, a fixed band height, or a background-image.
- Covers are decorative because the post title is next to them. Keep `alt=""` and `aria-hidden="true"`.
- Use width 1200 for listing cards and 1600 for the homepage featured cover.
- Local post covers come from `getCover(post)`. A post without a cover simply omits the band.

### 6.4 Photo tile and caption

```astro
<article class="info-card member-card" style={`--tile-accent: ${accent};`}>
  <div class="tile-photo member-photo">
    <img src={photo} alt={`Photo of ${nickname}`} width="400" height="400" loading="lazy" decoding="async" />
  </div>
  <div class="tile-caption">
    <h2 class="member-nickname">{nickname}</h2>
    <p class="member-tags">{tags.join(' · ')}</p>
  </div>
</article>
```

- `.tile-photo` fills the remaining card height; the image is absolutely positioned with `object-fit: cover`.
- `.tile-caption` is the bar underneath. Keep names in Inter, not the pixel font.
- Member and pet photos use a square `aspect-ratio: 1 / 1`. They grow together when a neighbour is taller.
- Tags are plain text joined with ` · ` in JetBrains Mono. Do not reintroduce pills on these cards.
- Member/pet accents come from the first tag via `memberAccent`/`petAccent` in `lib/accents.ts`. If you add a category, update the map there (and `tags.css` only if the tag also appears on article pages).
- The Pwny tile is the exception: text left, photo right at 38%, stacking photo-above-text on phones. Do not add secondary links to it.

### 6.5 Page hero

```astro
<header class="page-hero">
  <div class="page-hero-text">
    <h1 class="page-title">Pwnissa Academy</h1>
    <p class="page-tagline">From zero to CTF</p>
    <p>One short paragraph.</p>
    <div class="page-hero-links">
      <a href="/training/pwnissa-academy" class="tile-link">Join the Academy <Arrow /></a>
    </div>
  </div>
  <div class="tile-photo page-hero-photo">
    <img src="/images/photo.webp" alt="Describe the photo" width="1280" height="721" fetchpriority="high" decoding="async" />
  </div>
</header>
```

- Two equal columns, top-aligned so the gold page title sits at the same height on every hero page; 28px gap. Stacks at ≤768.
- The photo is 16:9 with a hairline border. Use an optimised WebP and set `fetchpriority="high"` for the page's main image.
- Keep the intro to one or two short paragraphs and at most two links. Long-form detail belongs in the tiles below.

### 6.6 Topic list and edition columns

```astro
<ul class="topic-list">
  <li>
    <span class="topic-name">Web</span>
    <p>Find and exploit flaws in websites and web applications.</p>
  </li>
</ul>

<div class="edition-grid">
  <div class="edition">
    <h3>2026/2027 · In progress</h3>
    <p>One short paragraph.</p>
  </div>
</div>
```

- `.topic-list` is a name/description grid: 132px label column, 16px gap, hairline between rows. At ≤768 it becomes 104px/12px.
- `.topic-name` uses the pixel font at 1.25rem (1rem on phones) in the tile accent.
- `.edition-grid` is three equal columns inside a `span-2` tile, 28px gap. It becomes one column at ≤992. Each edition has a JetBrains Mono `h3`, a short paragraph, and optionally one `.tile-link`.

### 6.7 Listing cards and the Blog index

- The Blog listing is a lead plus index rows, not a card grid. The newest post opens the page as `PostLead`: one wide quiet tile, text left and cover right at 38% (16:9 minimum, Pwny-tile layout; stacks photo-on-top on phones). Every other post is a `PostRow`: a hairline row with a JetBrains Mono date column (132px, full-width under the title on phones), the title, `author · tags`, and, when the post has a cover, a thumbnail that keeps the cover's real ratio (`--thumb-ratio`, 168px wide, height clamped 64-128px; 96px/44-88px on phones) framed with the tile hairline so wide banners are never cut into a strange format. Rows size to themselves, so posts never stretch to match a taller neighbour. Local posts are green, external teal; external titles keep the external SVG arrow and an `.sr-only` "External post".
- `MemberCard`: square photo, nickname, optional real name, plain-text tags, a small external-arrow link if the member has a valid `http` link.
- `PetCard`: square photo, name, optional description, plain-text tags.
- All are `.info-card` or `post-index-row` and must not grow their own card chrome.

## 7. Page recipes

### Listing page (Blog, members, pets)

1. `Layout` with `pixelFont`.
2. `.page-section > .container`.
3. `.page-header` with one `h1.page-title` and one `.page-subtitle`.
4. Blog renders `PostLead` + `post-index` rows; members and pets use `.tile-grid` with `--4` and `--3`.
5. Render the shared card component per item.
6. Optional full-width callout as a `span-2` tile (the pets link on the members page).

### Teaching / deep-dive page

1. `Layout` with `pixelFont`.
2. `.page-hero` with title, tagline, intro, links, and a 16:9 photo.
3. `.tile-grid tile-grid--2 tile-grid--prose`.
4. Two short intro tiles, then wide `span-2` tiles for editions, recognition, or next steps.
5. One clear exit at the end; do not repeat the hero links in every tile.

### New homepage tile

1. Create `project/src/components/home/NameTile.astro` using `.info-card`, one accent, one `h2`, one short body, at most one link.
2. Add it to `project/src/pages/index.astro`.
3. Update `bento.css` area maps for desktop, tablet, and phone.
4. Re-check the README inset and wipe if the story tile's collapsed width changes.
5. Measure all three widths; the grid must have no empty cells.

## 8. Motion and interaction

| Interaction | Duration / easing |
| --- | --- |
| Border/colour hover | 0.2s ease |
| Arrow shift | 0.2s ease |
| Navbar hide/show | 0.3s ease-in-out |
| README open | 0.36s `cubic-bezier(.2,.7,.2,1)` |
| README close | 0.36s `cubic-bezier(.4,0,.6,1)` |
| Roster swap | every 3s; 220ms flip out/in |

- Animate `transform`, `opacity`, and `clip-path` only. Do not animate width, height, top, or left.
- Under `prefers-reduced-motion: reduce`, disable the vibrate, arrow transition, README wipe, and roster swap.
- Pause looping or timed animation when the tile is off-screen or the tab is hidden.
- The README opens and closes from a click anywhere on the tile, except links and text selection. Escape closes it and returns focus to the toggle. Keep `aria-expanded`, `aria-controls`, and `hidden` in sync.
- Roster swap: preload the next photo, cancel the `fill: forwards` flip-out animation before changing `src`, and never leave a photo invisible. Respect reduced motion and `document.hidden`.
- Easter eggs are part of the design: 5 clicks on the logo reveals the panissa recipe; 5 clicks on the Pwny photo opens the horserace. Do not rename `#logo-tile`, `#main-glitch-logo`, `#pwny-easter-egg`, `.is-revealed`, `.vibrating`, or the horserace modal IDs.

## 9. Accessibility

- One `h1`; tile labels are `h2`; subsections are `h3`. Do not use headings for visual size.
- Use real links for navigation and real `<button>`s for actions.
- The global reset removes link outlines, so every new interactive component must define `:focus-visible` with a 2px accent outline and 4px offset. Reuse the patterns in `tiles.css`.
- Toggles need `aria-expanded`, `aria-controls`, and a `hidden` attribute on collapsed content. Escape closes overlays.
- Decorative covers: empty `alt`, `aria-hidden="true"` on the wrapper. Informative photos: describe the person or scene, not "image".
- Icon-only links need `aria-label`. External links use `rel="noopener noreferrer"`.
- `--accent-blue` is too dark for text on black. Use teal or gold for anything that must be read; Network and bird accents use `--accent-indigo`.
- Do not remove `.sr-only`, reduced-motion guards, or the `visibilitychange`/`IntersectionObserver` checks.

## 10. Images

- Content covers: import through `astro:assets` (`Image`) so the build optimises them. Use `getCover(post)` for local posts.
- Public photos (members, pets, Pwny, hero): pre-optimise to WebP, max 1280px on the long edge, quality 80. Keep the original file untouched. The two Teaching heroes follow this rule.
- Always set intrinsic `width`/`height` to reserve space. Use `loading="lazy"` and `decoding="async"` below the fold; the page hero uses `fetchpriority="high"`.
- File names are lowercase kebab-case, no spaces. Put shared images in `project/public/images/`, member photos in `project/public/immagini_membri/`.
- A local post whose `frontmatter.image` points to a missing file cannot be featured. Check the file exists before relying on it.
- Do not use a screenshot as a design reference when a DOM measurement can answer the question.

## 11. Do / Don't

| Do | Don't |
| --- | --- |
| Use `.info-card` + `.card-content` | Recreate card chrome per page |
| Use tokens from `global.css` | Hard-code a new hex for a one-off |
| Use `--tile-accent` for labels/links | Colour body text with an accent |
| Use `.tile-link` + arrow | Add a filled or full-width button |
| Use `--cover-ratio` + `object-fit: cover` | Use `contain` or a fixed cover height |
| Let each Blog index row size to itself | Force Blog posts into equal-height grid rows |
| Use a plain hyphen in the pixel font | Use `–` or `—` in a pixel-font label |
| Use 80+ challenges | Use "70+" or "70 original challenges" |
| Call the section Blog | Call every post a writeup |
| Let the body flex place the footer | Add `min-height: 100vh` to a section |
| Keep animation on transform/opacity | Animate layout properties |
| Add width/height and alt text | Ship a multi-MB JPG or an unsized image |
| Measure at 1440/820/390 | Assume the desktop layout holds |

## 12. Migration status

| Area | Status |
| --- | --- |
| `/` | Redesigned |
| `/blog` | Redesigned index (lead + rows) |
| `/members` | Redesigned |
| `/our-pets` | Redesigned |
| `/training/pwnissa-academy` | Redesigned |
| `/training/cyberchallenge` | Redesigned |
| `/about` | Legacy; do not use its styles as a reference |
| `/blog/*` article body | Legacy prose (`blog.css`); out of scope |
| `Callout.astro`, `tags.css` | Legacy; article pages only |

When touching a legacy page, port it to the page shell and tiles. Do not copy `.cta-button`, `.intro-section`, tag pills, or the old `.section` pattern into new components.

## 13. Definition of done

- `cd project && npm run check` passes (types, via `astro check`).
- `cd project && npm run build` passes.
- Check the changed page at 1440×900, 820×1180, and 390×844.
- No horizontal page scroll. No element wider than its box (ignoring intentional `overflow: hidden`).
- All images complete and have non-zero natural dimensions.
- Short pages do not scroll; long pages end at the footer with no gap below it.
- Keyboard: every control is reachable, focus is visible, Escape closes overlays.
- Reduced motion: no wipe, flip, or vibrate; content still opens.
- Copy facts checked: Blog naming, 80+, 2026/2027 in progress.
- No legacy classes or styles added.
- If a token or shared pattern changed, `STYLEGUIDE.md` is updated in the same commit.
- Commit on the current feature branch. Do not touch `main`, push, or merge unless asked.

Useful in-browser check:

```js
const report = {
  horizontalScroll: document.documentElement.scrollWidth > innerWidth,
  overflowing: [...document.querySelectorAll('main *')].filter((el) =>
    el.scrollWidth > el.clientWidth + 1 &&
    getComputedStyle(el).overflowX !== 'hidden' &&
    el.clientWidth > 0
  ).length,
  brokenImages: [...document.images].filter((img) => !img.complete || !img.naturalWidth).length,
};
console.table(report);
```
