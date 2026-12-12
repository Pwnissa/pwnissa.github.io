# Agent instructions — Pwnissa website

The Astro site lives in `project/`. Read `STYLEGUIDE.md` before any UI work; it is the usage reference for the redesigned tile system. `project/src/styles/global.css` is the source of truth for token values.

## Commands

```bash
cd project
npm run dev      # local dev server
npm run build    # must pass before finishing
npm run check    # type check (astro check); must pass before finishing
```

## Non-negotiables

- Work on the current feature branch. Do not commit to `main`, push, or merge unless explicitly asked.
- Use only the new tile system: `tiles.css` for pages/components and `bento.css` for the homepage. Do not use or extend the legacy `/about` styles, `blog.css`, `tags.css`, `.cta-button`, `.intro-section`, or `.section`.
- Every redesigned page uses `Layout` + `.page-section > .container`. Do not duplicate the navbar or footer.
- Use the tokens in `global.css`. Do not invent colours or spacing values for a one-off.
- Container 1240px; gaps 28 / 24 / 20px; card padding 36 / 28 / 24px; radius 4px.
- Fonts: Inter for body/UI, JetBrains Mono for metadata, `PwnissaLogoFont` only for page titles, tile labels, stats, and fact values. No en/em dashes in the pixel font: use `-`. No synthetic bold.
- Accents label; they never colour body text. `--accent-blue` is never text.
- Links are `.tile-link` with an arrow from `project/src/components/Arrow.astro`: `<Arrow />` internal, `<Arrow direction="external" />` external (with `rel="noopener noreferrer"`). Never use the `↗`/`→` characters in markup: iOS renders `↗` as emoji, ignoring the accent colour. No new filled or full-width buttons.
- Covers use `--cover-ratio`, `object-fit: cover`, centred, 120–280px. Never `contain` or a fixed height.
- Do not add `min-height: 100vh` to sections. `body` is a flex column and keeps the footer at the bottom.
- Images need `width`/`height` and alt text. Covers are decorative (empty alt + `aria-hidden` wrapper). Prefer WebP for public photos.
- Respect `prefers-reduced-motion`; pause animation off-screen or when the tab is hidden.
- Keep the 5-click logo recipe and Pwny horserace easter eggs working.
- Section naming is **Blog**; a *writeup* is one type of post. Facts: **80+** challenges, 2026/2027 Academy **in progress**.
- Leave unrelated untracked files alone (`project/.gdb_history`, `project/example1`, `project/example1.c`).

## Before finishing

- Build passes.
- Check the changed page at 1440×900, 820×1180, and 390×844.
- No horizontal scroll or text overflow; all images load.
- Short pages do not scroll; long pages end at the footer with no gap.
- Keyboard focus is visible; overlays close with Escape; reduced motion works.
- If you changed a token or a shared pattern, update `STYLEGUIDE.md` in the same commit.
- Commit on the current branch only.
