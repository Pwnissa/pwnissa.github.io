/**
 * member-thumbs.mjs — pre-cropped thumbnails for the homepage member mosaic.
 *
 * The MembersTile mosaic shows ~130px cells, but the roster photos are
 * 100-200KB originals. This script generates a 256px square WebP thumbnail
 * (sharp on 2x screens) for every photo in public/immagini_membri/, using
 * the same crop the tile CSS would make (object-position: center 35%).
 *
 * Runs automatically before dev, build and deploy via the predev/prebuild/
 * predeploy hooks. The thumbnails are derived files: they are gitignored
 * and simply ship with the rest of public/ when Astro copies it to dist/.
 * Incremental: a thumbnail is only regenerated when its source is newer.
 */
import { readdir, mkdir, stat } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = path.resolve(import.meta.dirname, '..');
const SRC_DIR = path.join(ROOT, 'public', 'immagini_membri');
const OUT_DIR = path.join(SRC_DIR, 'thumbs');
const SIZE = 256;      // mosaic cells are ~130px; 2x DPR stays sharp
const FOCUS_Y = 0.35;  // mirrors object-position: center 35% in the tile CSS

// The crop window the browser would show: a square of side min(w,h),
// horizontally centred, vertically placed so the 35% line of the photo
// lands 35% into the window. Clamped for near-square originals.
function squareCrop(width, height) {
  const side = Math.min(width, height);
  const left = Math.round((width - side) / 2);
  const top = Math.min(
    Math.max(0, Math.round((height - side) * FOCUS_Y)),
    height - side,
  );
  return { left, top, width: side, height: side };
}

const files = (await readdir(SRC_DIR, { withFileTypes: true }))
  .filter((f) => f.isFile() && /\.(jpe?g|png|webp)$/i.test(f.name))
  .map((f) => f.name);

if (files.length === 0) {
  console.warn('member thumbs: no photos found in', SRC_DIR);
  process.exit(0);
}

await mkdir(OUT_DIR, { recursive: true });

let made = 0;
let kept = 0;
for (const file of files) {
  const src = path.join(SRC_DIR, file);
  const out = path.join(
    OUT_DIR,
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
      .extract(squareCrop(meta.width, meta.height))
      .resize(SIZE, SIZE)
      .webp({ quality: 80 })
      .toFile(out);
    made++;
  } catch (err) {
    // Never block a deploy on one bad photo: the runtime mosaic already
    // skips photos that fail to load.
    console.warn(`member thumbs: skipping ${file} (${err.message})`);
  }
}

console.log(`member thumbs: ${made} generated, ${kept} up to date`);
