/**
 * pets.js — tiny companions that walk around the homepage bento tiles and
 * are affected by gravity. The Pixel Pwny horse is the first one.
 *
 * A pet is a catalog entry (see PETS below): a sprite sheet, its frame
 * layout, a display size and a walk speed. Adding a pet means dropping a
 * sheet in public/pets/ plus one entry here — the Pet class, physics and
 * spawning are shared.
 *
 * Unlocking is tied to the site's secrets: winning the Pwny horserace, for
 * example, calls unlockPet('horse'). The unlock moment gets a banner that
 * drops in from the top of the screen, Stardew community-center style.
 * Unlocked pets are remembered in localStorage and wake up on every later
 * visit (wakePets()).
 *
 * This module is lazy-loaded (dynamic import) exactly like
 * scripts/horserace.js: until a pet spawns, none of this code — art, CSS,
 * physics loop — is downloaded or parsed. Once active, everything runs on
 * a single requestAnimationFrame loop using only transform changes, so it
 * stays on the compositor and never triggers layout.
 *
 * Interactions:
 *  - click / tap him: he hops
 *  - grab and fling him: he flies with real throw velocity, bounces on hard landings
 *  - the bottom of the screen is solid ground: he can never fall below it, and
 *    scrolling presses him onto it (flat on the ground) when it lifts into him
 *  - left alone: he walks, idles, waves hello at random, hops from tile to
 *    tile, lies down on tile edges, and when a fall (or a fling) hits too
 *    hard he bounces once, lands flat on the ground and needs a moment
 *
 * prefers-reduced-motion: he spawns on a card in a static hello pose and does
 * not animate. The loop is skipped entirely; rAF naturally stops when the
 * tab is hidden.
 */

import '../styles/pets.css';

// ---------------------------------------------------------------- constants

const MAX_PETS = 4;      // total live pets across all kinds

const GRAVITY = 2200;     // px/s^2
const TERMINAL = 1400;    // max fall speed, px/s
const HOP_V = 330;        // random hop while walking
const JUMP_V = 430;       // click jump
const STUN_V = 760;       // landing faster than this leaves him flat on the ground
const BOUNCE_K = 0.38;    // a hard impact rebounds with this fraction of the speed
const BOUNCE_MIN_V = 240; // ...but at least this, so every hard fall visibly hops
const BOUNCE_MAX_V = 560; // ...and at most this: a little bounce, not a jump
const BOUNCE_VX = 900;    // horizontal touchdown speed that also counts as "too hard"
const FLING_MAX = 1600;   // throw speed clamp, px/s
const SCROLL_STUN_V = 900; // scrolling the floor up faster than this stuns him
const EDGE = 8;           // px of platform-edge forgiveness when standing

// Animation timing: how long each frame of a cycle is held. The walk cycle
// (6 frames x 0.16s) lasts about one stride at the horse's speed.
const WALK_FRAME_S = 0.16;
const HI_FRAME_S = 0.15;
const IDLE_FRAME_S = 0.4;

// Tile hops: how far a pet is willing to jump to a neighbouring tile.
// A bigger, bolder pet only needs these raised in one place.
const HOP_T = 0.45;       // assumed flight time when aiming a hop, s
const HOP_V_MIN = 80;     // horizontal hop speed floor, px/s
const HOP_V_MAX = 340;    // ...and cap
const HOP_GAP_MAX = 170;   // widest gutter crossed, px
const HOP_RISE_MAX = 64;   // highest step up, px
const HOP_DROP_MAX = 110;  // deepest step down, px

// Unlocked pets are remembered here: a JSON array of catalog ids.
// index.astro reads the same key to decide whether to load this module at
// all — keep the two in sync.
const STORAGE_KEY = 'pwnissa:pets';

const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------------------------------------------------------------- pet catalog

// A pet sheet is one horizontal strip of square cells, `art` px each, feet on
// the cell's bottom edge. Frame names follow the horse's convention; the
// walk and wave cycles are derived from the walk_* / hi_* names.
//   walk_0..N  gait cycle   hi_0..N  wave cycle   idle_a/idle_b  idle poses
//   fall       airborne     grounded flat on face ground    lying down
const PETS = {
  horse: {
    name: 'Pixel Pwny',
    sheet: '/pets/horse.webp',
    art: 200,   // sprite cell in the sheet, px
    size: 72,   // display size, px
    speed: 70,  // walk speed, px/s — one stride per walk cycle (~a body length)
    frames: {
      walk_0: 0, walk_1: 1, walk_2: 2, walk_3: 3, walk_4: 4, walk_5: 5,
      hi_0: 6, hi_1: 7, hi_2: 8, hi_3: 9, hi_4: 10, hi_5: 11,
      idle_a: 12, idle_b: 13,
      fall: 14, grounded: 15, ground: 16,
    },
  },
};

// ---------------------------------------------------------------- pixel art

// One tiny offscreen canvas per frame per pet, sliced from the sheet once;
// pets blit from these. Loaded lazily, cached per pet id.
const petArt = new Map(); // id -> { frames: {name -> canvas}, walk: [], hi: [] }

function buildFrames(cfg) {
  return new Promise((resolve, reject) => {
    const sheet = new Image();
    sheet.onload = () => {
      const frames = {};
      for (const [name, cell] of Object.entries(cfg.frames)) {
        const cv = document.createElement('canvas');
        cv.width = cfg.size;
        cv.height = cfg.size;
        const ctx = cv.getContext('2d');
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(sheet, cell * cfg.art, 0, cfg.art, cfg.art, 0, 0, cfg.size, cfg.size);
        frames[name] = cv;
      }
      const cycle = (prefix) =>
        Object.keys(cfg.frames).filter((n) => n.startsWith(prefix + '_')).sort();
      resolve({ frames, walk: cycle('walk'), hi: cycle('hi') });
    };
    sheet.onerror = reject;
    sheet.src = cfg.sheet;
  });
}

// ---------------------------------------------------------------- platforms

// A platform is a walkable top edge, in document coordinates.
// The five .info-card bento tiles + the footer. The screen bottom is a
// separate, dynamic floor: see the `floor` object below.
function computePlatforms() {
  const sx = window.scrollX || 0;
  const sy = window.scrollY || 0;
  const list = [];

  document.querySelectorAll('.bento-grid .info-card').forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.width > 0) {
      list.push({ y: r.top + sy, left: r.left + sx, right: r.right + sx });
    }
  });

  const footer = document.querySelector('footer.footer');
  if (footer) {
    const r = footer.getBoundingClientRect();
    list.push({ y: r.top + sy, left: r.left + sx, right: r.right + sx });
  }

  platforms = list;
}

let platforms = [];

// The bottom of the screen is solid ground: he can never fall below it.
// It moves as the user scrolls, so it is recomputed every frame.
const floor = { y: 0, left: -1e5, right: 1e5 };

function updateFloor() {
  const doc = document.documentElement;
  floor.y = Math.min((window.scrollY || 0) + window.innerHeight, doc.scrollHeight);
}

// --------------------------------------------------------------- the pet

// One live pet. Everything pet-specific (art, size, speed) comes from its
// catalog entry; the physics and behaviour below are shared by all kinds.
class Pet {
  constructor(cfg, art) {
    this.cfg = cfg;   // catalog entry: sheet layout, size, speed
    this.art = art;   // built frames + derived cycles for this pet kind
    this.size = cfg.size;
    this.x = 0;
    this.y = 0;
    this.vx = 0;
    this.vy = 0;
    this.facing = 1;
    this.state = 'air'; // air | walk | idle | sit | hello | stunned | grabbed
    this.stateT = 0;
    this.nextDecision = 1.5 + Math.random() * 3;
    this.idleFor = 0;
    this.sitFor = 0;
    this.helloFor = 0;
    this.stunFor = 0;
    this.greeted = false;
    this.frame = 'walk_0';
    this.lastFrame = null;
    this.frameT = 0;
    this.grabHistory = [];
    this.bounces = 0;     // rebounds left before a hard landing settles him
    this.downT = 0;
    this.downX = 0;
    this.downY = 0;

    this.el = document.createElement('div');
    this.el.className = 'pet';
    this.el.style.width = `${this.size}px`;
    this.el.style.height = `${this.size}px`;
    this.el.setAttribute('aria-hidden', 'true');
    this.inner = document.createElement('div');
    this.inner.className = 'pet-inner';
    this.canvas = document.createElement('canvas');
    this.canvas.width = this.size;
    this.canvas.height = this.size;
    this.ctx = this.canvas.getContext('2d');
    this.ctx.imageSmoothingEnabled = false;
    this.inner.appendChild(this.canvas);
    this.el.appendChild(this.inner);
    document.body.appendChild(this.el);

    if (!REDUCED) this.bindPointer();
  }

  bindPointer() {
    const toDoc = (e) => ({
      x: e.clientX + (window.scrollX || 0),
      y: e.clientY + (window.scrollY || 0),
    });

    this.el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.el.setPointerCapture(e.pointerId);
      const p = toDoc(e);
      this.downT = performance.now();
      this.downX = p.x;
      this.downY = p.y;
      this.grabHistory = [{ t: this.downT, x: p.x, y: p.y }];
      this.bounces = 0;
      this.state = 'grabbed';
      this.stateT = 0;
    });

    this.el.addEventListener('pointermove', (e) => {
      if (this.state !== 'grabbed') return;
      const p = toDoc(e);
      this.x = p.x - this.size / 2;
      this.y = p.y - this.size / 2;
      const now = performance.now();
      this.grabHistory.push({ t: now, x: p.x, y: p.y });
      while (this.grabHistory.length > 6) this.grabHistory.shift();
    });

    const release = (e) => {
      if (this.state !== 'grabbed') return;
      const now = performance.now();
      const p = toDoc(e);

      // Tap: a quick press without movement is a jump, not a throw.
      const moved = Math.hypot(p.x - this.downX, p.y - this.downY);
      if (now - this.downT < 250 && moved < 6) {
        this.vy = -JUMP_V;
        this.vx = this.facing * 60;
        this.state = 'air';
        return;
      }

      // Fling: velocity from the recent pointer trail.
      const trail = this.grabHistory;
      const old = trail.find((h) => now - h.t <= 120) || trail[0];
      const dt = Math.max(now - old.t, 16);
      const vx = ((p.x - old.x) / dt) * 1000;
      const vy = ((p.y - old.y) / dt) * 1000;
      const speed = Math.hypot(vx, vy);
      const k = speed > FLING_MAX ? FLING_MAX / speed : 1;
      this.vx = vx * k;
      this.vy = Math.min(vy * k, TERMINAL);
      this.state = 'air';
    };

    this.el.addEventListener('pointerup', release);
    this.el.addEventListener('pointercancel', release);
  }

  feet() {
    return this.y + this.size;
  }

  // The platform currently under his feet, if any (tiles, footer, screen floor).
  platformUnder() {
    const f = this.feet();
    for (const p of [...platforms, floor]) {
      if (Math.abs(p.y - f) < 3 && this.x + this.size > p.left - EDGE && this.x < p.right + EDGE) {
        return p;
      }
    }
    return null;
  }

  supported() {
    return this.platformUnder() !== null;
  }

  clampX() {
    const maxX = document.documentElement.scrollWidth - this.size - 8;
    if (this.x < 8) {
      this.x = 8;
      this.facing = 1;
    } else if (this.x > maxX) {
      this.x = maxX;
      this.facing = -1;
    }
  }

  decide() {
    this.stateT = 0;
    this.nextDecision = 1.5 + Math.random() * 3;
    const r = Math.random();
    const p = this.platformUnder();

    if (r < 0.15) {
      this.facing = -this.facing;
    } else if (r < 0.32) {
      // sometimes a hello wave instead of a plain idle
      if (Math.random() < 0.3) {
        this.state = 'hello';
        this.helloFor = 1.2;
      } else {
        this.state = 'idle';
        this.idleFor = 1 + Math.random() * 2;
      }
    } else if (r < 0.42) {
      this.vy = -HOP_V;
      this.state = 'air';
    } else if (p && r < 0.55) {
      const nearRight = Math.abs(this.x + this.size - p.right) < 26;
      const nearLeft = Math.abs(this.x - p.left) < 26;
      if (nearRight || nearLeft) {
        this.state = 'sit';
        this.sitFor = 2.5 + Math.random() * 2.5;
        this.facing = nearRight ? 1 : -1;
      }
    }
    // otherwise: keep walking
  }

  land(impact) {
    this.stateT = 0;
    this.frameT = 0;

    // Too much momentum: one little rebound off the ground before he
    // settles. The bounce keeps part of his horizontal speed, so a hard
    // fling skids him forward while he hops. (Hop landings stay well
    // below both thresholds.)
    const hardHit = impact > STUN_V || Math.abs(this.vx) > BOUNCE_VX;
    if (hardHit && this.bounces < 1) {
      this.bounces += 1;
      const rebound = impact > STUN_V
        ? Math.max(BOUNCE_MIN_V, Math.min(impact * BOUNCE_K, BOUNCE_MAX_V))
        : BOUNCE_MIN_V;
      this.vy = -rebound;
      this.vx *= 0.6;
      this.state = 'air';
      return;
    }

    this.vy = 0;
    this.vx = 0;
    this.nextDecision = 0.8 + Math.random() * 2;

    // Hard landing -- or the touchdown after its bounce: flat on the
    // ground for a moment.
    if (hardHit || this.bounces > 0) {
      this.bounces = 0;
      this.state = 'stunned';
      this.stunFor = 0.9 + Math.random() * 0.4;
      return;
    }

    // First landing after spawning: he waves hello, then walks off.
    if (!this.greeted) {
      this.greeted = true;
      this.state = 'hello';
      this.helloFor = 1.4;
      return;
    }
    this.state = 'walk';
  }

  // Getting up after a stun: greet once (if this was the entrance), else walk.
  getUp() {
    this.stateT = 0;
    this.frameT = 0;
    this.bounces = 0;
    this.nextDecision = 0.8 + Math.random() * 2;
    if (!this.greeted) {
      this.greeted = true;
      this.state = 'hello';
      this.helloFor = 1.4;
      return;
    }
    this.state = 'walk';
  }

  // Nearest tile worth hopping to from the current platform's facing edge.
  findHopTarget(p) {
    let best = null;
    for (const q of platforms) {
      if (q === p) continue;
      if (this.facing > 0) {
        const gap = q.left - p.right;
        if (gap >= -4 && gap <= HOP_GAP_MAX && q.y >= p.y - HOP_RISE_MAX && q.y <= p.y + HOP_DROP_MAX) {
          if (!best || q.left < best.left) best = q;
        }
      } else {
        const gap = p.left - q.right;
        if (gap >= -4 && gap <= HOP_GAP_MAX && q.y >= p.y - HOP_RISE_MAX && q.y <= p.y + HOP_DROP_MAX) {
          if (!best || q.right > best.right) best = q;
        }
      }
    }
    return best;
  }

  hopTo(target) {
    // Aim a little way into the target, on the side we come from, and keep
    // the clamp sign-aware so leftward hops actually fly left.
    const into = Math.min((target.right - target.left) / 2, 60);
    const tx = this.facing > 0 ? target.left + into : target.right - into;
    const dx = tx - this.x;
    // Jump hard enough to rise above the target, then let the arc carry him.
    const rise = Math.max(0, this.y + this.size - target.y);
    const vJump = Math.max(JUMP_V, Math.sqrt(2 * GRAVITY * (rise + 12)));
    const want = dx / HOP_T;
    const mag = Math.max(HOP_V_MIN, Math.min(HOP_V_MAX, Math.abs(want)));
    this.vx = (want < 0 ? -1 : 1) * mag;
    this.vy = -vJump;
    this.state = 'air';
    this.stateT = 0;
  }

  update(dt) {
    // The screen bottom is solid: if scrolling lifted the floor past him
    // (or he ended up below it), he is pressed onto it. A fast scroll-up
    // slams the ground into him -- faceplant -- while a slow one just
    // carries him along.
    if (this.state !== 'grabbed' && this.feet() > floor.y + 1) {
      this.y = floor.y - this.size;
      this.vx = 0;
      this.vy = 0;
      if (this.state !== 'stunned' && floorV < -SCROLL_STUN_V) {
        this.state = 'stunned';
        this.stateT = 0;
        this.frameT = 0;
        this.stunFor = 0.8;
      }
    }

    this.stateT += dt;

    switch (this.state) {
      case 'grabbed':
        return; // position follows the pointer

      case 'air': {
        this.vy = Math.min(this.vy + GRAVITY * dt, TERMINAL);
        const prevFeet = this.feet();
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        this.clampX();

        if (this.vy >= 0) {
          const f = this.feet();
          let landY = null;
          for (const p of [...platforms, floor]) {
            if (
              p.y >= prevFeet - 0.5 &&
              p.y <= f &&
              this.x + this.size > p.left - EDGE &&
              this.x < p.right + EDGE &&
              (landY === null || p.y < landY)
            ) {
              landY = p.y;
            }
          }
          if (landY !== null) {
            this.y = landY - this.size;
            this.land(this.vy);
          }
        }
        break;
      }

      case 'walk': {
        this.vx = this.facing * this.cfg.speed;
        this.x += this.vx * dt;
        if (!this.supported()) {
          this.state = 'air';
          this.stateT = 0;
          break;
        }
        // At a tile edge: hop across to a neighbouring tile instead of
        // walking off it, when there is one within reach.
        const p = this.platformUnder();
        if (p && p.right < 1e4) {
          const edgeDist = this.facing > 0 ? p.right - (this.x + this.size) : this.x - p.left;
          if (edgeDist < 16) {
            const target = this.findHopTarget(p);
            if (target && Math.random() < 0.8) {
              this.hopTo(target);
              break;
            }
          }
        }
        if (this.stateT > this.nextDecision) this.decide();
        this.clampX();
        break;
      }

      case 'idle': {
        if (!this.supported()) {
          this.state = 'air';
          this.stateT = 0;
        } else if (this.stateT > this.idleFor) {
          this.state = 'walk';
          this.stateT = 0;
          this.nextDecision = 1.5 + Math.random() * 3;
        }
        break;
      }

      case 'hello': {
        if (!this.supported()) {
          this.state = 'air';
          this.stateT = 0;
        } else if (this.stateT > this.helloFor) {
          this.state = 'walk';
          this.stateT = 0;
          this.nextDecision = 1.5 + Math.random() * 3;
        }
        break;
      }

      case 'sit':
      case 'stunned': {
        if (!this.supported()) {
          this.state = 'air';
          this.stateT = 0;
        } else if (this.state === 'stunned') {
          // Stun and sit time out separately: a stunned guy must not fall
          // through to the sit timer (sitFor is 0 for him).
          if (this.stateT > this.stunFor) this.getUp();
        } else if (this.stateT > this.sitFor) {
          this.state = 'walk';
          this.stateT = 0;
          this.nextDecision = 1.5 + Math.random() * 3;
        }
        break;
      }
    }
  }

  // Frame at this.frameT from a cycling frame list, holding each frame
  // for frameS seconds.
  cycleFrame(list, frameS) {
    return list[Math.floor(this.frameT / frameS) % list.length];
  }

  render(dt) {
    // Frame choice per state. Cycles (walk, hello, idle) advance frameT and
    // pick from their frame list; the rest are single poses.
    if (this.state === 'walk') {
      this.frameT += dt;
      this.frame = this.cycleFrame(this.art.walk, WALK_FRAME_S);
    } else if (this.state === 'hello') {
      this.frameT += dt;
      this.frame = this.cycleFrame(this.art.hi, HI_FRAME_S);
    } else if (this.state === 'air' || this.state === 'grabbed') {
      this.frame = 'fall';
    } else if (this.state === 'stunned') {
      this.frame = 'grounded';
    } else if (this.state === 'sit') {
      this.frame = 'ground';
    } else {
      // idle: alternate the two idle poses for a bit of life
      this.frameT += dt;
      this.frame = Math.floor(this.frameT / IDLE_FRAME_S) % 2 === 0 ? 'idle_a' : 'idle_b';
    }

    // Only repaint the sprite when the frame actually changed.
    if (this.frame !== this.lastFrame) {
      this.lastFrame = this.frame;
      this.ctx.clearRect(0, 0, this.size, this.size);
      this.ctx.drawImage(this.art.frames[this.frame], 0, 0, this.size, this.size);
    }

    // Place him (no squash/stretch: the sprite is never compressed).
    this.inner.style.transform = `scaleX(${this.facing})`;
    this.el.style.transform = `translate3d(${Math.round(this.x)}px, ${Math.round(this.y)}px, 0)`;
  }

  // Reduced motion: place once, no loop.
  placeStatic() {
    const p = platforms[0];
    if (p) {
      this.x = p.left + 40;
      this.y = p.y - this.size;
    }
    // Reduced motion: no animation, so greet with the (static) hello pose.
    this.state = 'hello';
    this.render(0);
  }

  resnap() {
    // After a resize, put a static (reduced-motion) guy back on a platform.
    const f = this.feet();
    let best = null;
    for (const p of platforms) {
      if (p.y >= f - 4 && (best === null || p.y < best.y)) best = p;
    }
    if (best) this.y = best.y - this.size;
    this.clampX();
    this.render(0);
  }
}

// -------------------------------------------------------------- life cycle

// One rAF loop drives every live pet; the scene (platforms, floor) and the
// per-pet frame canvases are built lazily, once, on first need.
const activePets = [];
const artPromises = new Map(); // pet id -> Promise (frames loading)
let rafId = null;
let lastT = 0;
let lastFloorY = 0;
let floorV = 0; // px/s the screen floor moves (negative = rising, scroll up)
let sceneBound = false;

function loop(t) {
  rafId = requestAnimationFrame(loop);
  const dt = Math.min((t - lastT) / 1000, 0.05);
  lastT = t;
  if (document.hidden) return;
  updateFloor();
  const dy = floor.y - lastFloorY;
  floorV = dt > 0 ? dy / dt : 0;
  lastFloorY = floor.y;
  for (const g of activePets) {
    g.update(dt);
    g.render(dt);
  }
}

function ensureLoop() {
  if (rafId === null) {
    lastT = performance.now();
    rafId = requestAnimationFrame(loop);
  }
}

function ensureScene() {
  if (sceneBound) return;
  sceneBound = true;
  computePlatforms();
  updateFloor();
  window.addEventListener('resize', () => {
    computePlatforms();
    updateFloor();
    for (const g of activePets) {
      g.clampX();
      if (REDUCED) g.resnap();
    }
  });
}

function ensureArt(id) {
  if (!artPromises.has(id)) {
    artPromises.set(
      id,
      buildFrames(PETS[id]).then((art) => petArt.set(id, art))
    );
  }
  return artPromises.get(id);
}

// Remove every live pet and stop the loop. The scene binding and the art
// caches are kept, so the module is ready to spawn again immediately.
function despawnAll() {
  for (const pet of activePets) pet.el.remove();
  activePets.length = 0;
  if (rafId !== null) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }
}

// ------------------------------------------------------------------ storage

function loadUnlocked() {
  try {
    const v = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    return Array.isArray(v) ? v.filter((id) => PETS[id]) : [];
  } catch {
    return []; // storage unavailable: pets just never wake on their own
  }
}

function saveUnlocked(list) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {
    /* private mode etc.: unlocking still works for this visit */
  }
}

function clearUnlocked() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* private mode etc.: nothing stored to forget */
  }
}

// ------------------------------------------------------------------ banner

// The unlock moment gets a Stardew-style banner: it drops in from the top
// of the screen with the pet waving on it, holds, then slides away.
// Click or Escape dismisses it early.
const BANNER_HOLD_MS = 3400;
let bannerEl = null;
let bannerTimer = 0;
let bannerKey = null;

function showUnlockBanner(id) {
  hideBanner();

  const cfg = PETS[id];
  const el = document.createElement('div');
  el.className = 'pet-banner';
  el.setAttribute('role', 'status');
  el.setAttribute('aria-live', 'polite');

  const card = document.createElement('div');
  card.className = 'pet-banner-card';

  const sprite = document.createElement('canvas');
  sprite.className = 'pet-banner-sprite';
  sprite.width = 64;
  sprite.height = 64;
  sprite.setAttribute('aria-hidden', 'true');
  const sctx = sprite.getContext('2d');
  sctx.imageSmoothingEnabled = true;
  sctx.imageSmoothingQuality = 'high';

  const text = document.createElement('div');
  text.className = 'pet-banner-text';
  const kicker = document.createElement('span');
  kicker.className = 'pet-banner-kicker';
  kicker.textContent = 'You have unlocked';
  const title = document.createElement('div');
  title.className = 'pet-banner-title';
  title.textContent = cfg.name;
  text.append(kicker, title);

  card.append(sprite, text);
  el.appendChild(card);
  document.body.appendChild(el);
  bannerEl = el;

  // He waves from the banner once his frames are loaded (they load with
  // the spawn anyway; the text is already up by then).
  ensureArt(id)
    .then(() => {
      if (bannerEl !== el) return;
      const art = petArt.get(id);
      const frame = art.frames[art.hi[0]] || Object.values(art.frames)[0];
      if (frame) sctx.drawImage(frame, 0, 0, 64, 64);
    })
    .catch(() => {});

  // Enter on the next frame so the drop transition actually plays.
  requestAnimationFrame(() => el.classList.add('is-in'));

  el.addEventListener('click', () => hideBanner());
  bannerKey = (e) => {
    if (e.key === 'Escape') hideBanner();
  };
  document.addEventListener('keydown', bannerKey);
  bannerTimer = window.setTimeout(hideBanner, BANNER_HOLD_MS);
}

function hideBanner() {
  clearTimeout(bannerTimer);
  if (bannerKey) {
    document.removeEventListener('keydown', bannerKey);
    bannerKey = null;
  }
  const el = bannerEl;
  if (!el) return;
  bannerEl = null;
  if (REDUCED) {
    el.remove();
    return;
  }
  // Slide back up, then take it out of the DOM. The safety timeout covers
  // a missing transitionend (e.g. the tab was hidden mid-exit).
  el.classList.remove('is-in');
  el.addEventListener('transitionend', () => el.remove(), { once: true });
  window.setTimeout(() => el.remove(), 900);
}

// --------------------------------------------------------------- public API

/**
 * Spawn one pet of the given kind. Safe to call repeatedly; capped at
 * MAX_PETS in total. Falls in from the top middle of the screen (or sits
 * still under reduced motion).
 */
export function spawnPet(id) {
  if (!PETS[id] || activePets.length >= MAX_PETS) return;
  ensureArt(id)
    .then(() => {
      if (activePets.length >= MAX_PETS) return; // re-check after the await
      ensureScene();
      spawnOne(id);
    })
    .catch(() => {});
}

// The art is ready: give the pet a body and its drop-in.
function spawnOne(id) {
  const cfg = PETS[id];
  const pet = new Pet(cfg, petArt.get(id));
  activePets.push(pet);

  if (REDUCED) {
    pet.placeStatic();
    return;
  }

  // Drop in from the top middle of the screen, right under where the
  // unlock banner hangs; gravity takes it from there.
  const doc = document.documentElement;
  pet.x = (doc.scrollWidth - cfg.size) / 2;
  pet.y = (window.scrollY || 0) - cfg.size - 60 - Math.random() * 80;
  pet.state = 'air';
  pet.render(0);
  ensureLoop();
}

/**
 * The secret reward: unlock a pet. Saved to localStorage (so it wakes up on
 * every later visit), announced with a drop-in banner, and spawned right
 * away as the reward moment. Returns true only the first time, so winning
 * again never duplicates the pet.
 */
export function unlockPet(id) {
  if (!PETS[id]) return false;
  const list = loadUnlocked();
  if (list.includes(id)) return false;
  saveUnlocked([...list, id]);
  spawnPet(id);
  showUnlockBanner(id);
  return true;
}

/** True when a pet kind is already unlocked (stored). */
export function isUnlocked(id) {
  return loadUnlocked().includes(id);
}

/**
 * Wake every unlocked pet. index.astro calls this on load, after checking
 * the storage key itself so the module only downloads when there is
 * something to wake.
 */
export function wakePets() {
  for (const id of loadUnlocked()) spawnPet(id);
}

/**
 * Debug reset (Shift+F in dev): forget every unlock and despawn all pets,
 * so the unlock flow can be replayed from scratch.
 */
export function resetPets() {
  clearUnlocked();
  hideBanner();
  despawnAll();
}
