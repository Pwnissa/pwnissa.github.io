/**
 * image-thumbs.mjs — build-time thumbnails for the photo-heavy spots.
 *
 *   public/immagini_membri -> 256px square WebP (homepage member mosaic)
 *   public/img-pets        -> 800px square WebP (the pets page cards)
 *
 * Each set uses the same crop its CSS would make (square, focusY placing
 * the crop window), so nothing looks different — it just ships ~10x less
 * than the originals, which stay where they are for the full-size pages.
 *
 * Runs automatically before dev, build and deploy via the predev /
 * prebuild / predeploy hooks. The thumbnails are derived files: they are
 * gitignored and simply ship with the rest of public/ when Astro copies
 * it to dist/. Incremental: a thumbnail is only regenerated when its
 * source is newer.
 */
import { readdir, mkdir, stat } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = path.resolve(import.meta.dirname, '..');

// focusY mirrors the CSS object-position the browser would apply
// (0.35 = faces in the upper half of member photos, 0.5 = centred).
const SETS = [
  { dir: 'immagini_membri', size: 256, focusY: 0.35 },
  { dir: 'img-pets', size: 800, focusY: 0.5 },
];

// The crop window the browser would show: a square of side min(w,h),
// horizontally centred, vertically placed so the focus line of the photo
// lands the same distance into the window. Clamped for near-squares.
function squareCrop(width, height, focusY) {
  const side = Math.min(width, height);
  const left = Math.round((width - side) / 2);
  const top = Math.min(
    Math.max(0, Math.round((height - side) * focusY)),
    height - side,
  );
  return { left, top, width: side, height: side };
}

async function generateSet({ dir, size, focusY }) {
  const srcDir = path.join(ROOT, 'public', dir);
  const outDir = path.join(srcDir, 'thumbs');

  const files = (await readdir(srcDir, { withFileTypes: true }))
    .filter((f) => f.isFile() && /\.(jpe?g|png|webp)$/i.test(f.name))
    .map((f) => f.name);

  if (files.length === 0) {
    console.warn(`image thumbs: no photos found in ${srcDir}`);
    return { made: 0, kept: 0 };
  }

  await mkdir(outDir, { recursive: true });
  let made = 0;
  let kept = 0;

  for (const file of files) {
    const src = path.join(srcDir, file);
    const out = path.join(
      outDir,
      path.basename(file, path.extname(file)) + '.webp',
    );

    // Skip thumbnails that are already newer than their source.
    const [srcInfo, outInfo] = await Promise.all([
      stat(src),
      stat(out).catch(() => null),
    ]);
    if (outInfo && outInfo.mtimeMs >= srcInfo.mtimeMs) {
      kept++;
      continue;
    }

    try {
      // failOn: 'none' matches the browsers, which happily render photos
      // (some phone exports) that strict decoding would reject.
      const img = sharp(src, { failOn: 'none' }).rotate(); // honour EXIF orientation
      const meta = await img.metadata();
      if (!meta.width || !meta.height) throw new Error('unreadable image');

      await img
        .extract(squareCrop(meta.width, meta.height, focusY))
        .resize(size, size)
        .webp({ quality: 80 })
        .toFile(out);
      made++;
    } catch (err) {
      // Never block a deploy on one bad photo: the runtime mosaics
      // already skip photos that fail to load.
      console.warn(`image thumbs: skipping ${dir}/${file} (${err.message})`);
    }
  }

  return { made, kept };
}

let made = 0;
let kept = 0;
for (const set of SETS) {
  const r = await generateSet(set);
  made += r.made;
  kept += r.kept;
}
console.log(`image thumbs: ${made} generated, ${kept} up to date`);
