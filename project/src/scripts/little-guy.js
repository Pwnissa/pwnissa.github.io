/**
 * little-guy.js — Pixel Pwny, a tiny mascot that walks around the homepage
 * bento tiles and is affected by gravity.
 *
 * This module is lazy-loaded (dynamic import) exactly like scripts/horserace.js:
 * until spawnLittleGuy() is called the first time, none of this code — art,
 * CSS, physics loop — is downloaded or parsed. Once active, everything runs on
 * a single requestAnimationFrame loop using only transform changes, so it
 * stays on the compositor and never triggers layout.
 *
 * Interactions:
 *  - click / tap him: he hops
 *  - grab and fling him: he flies with real throw velocity, bounces on hard landings
 *  - left alone: he walks, idles, blinks, hops, waves hello, and lies down on tile edges
 *
 * prefers-reduced-motion: he spawns on a card in a static hello pose and does
 * not animate. The loop is skipped entirely; rAF naturally stops when the
 * tab is hidden.
 */

import '../styles/little-guy.css';

// ---------------------------------------------------------------- constants

const ART = 24;          // sprite grid, in art pixels
const SCALE = 2;          // art pixel -> CSS pixel
const SIZE = ART * SCALE; // 48px guy (keep in sync with .little-guy in little-guy.css)
const MAX_GUYS = 4;

const GRAVITY = 2200;     // px/s^2
const TERMINAL = 1400;    // max fall speed, px/s
const WALK_SPEED = 55;    // px/s
const HOP_V = 330;        // random hop while walking
const JUMP_V = 430;       // click jump
const BOUNCE_V = 700;     // landing faster than this bounces
const FLING_MAX = 1600;   // throw speed clamp, px/s
const EDGE = 14;          // px of platform-edge forgiveness when standing

const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------------------------------------------------------------- pixel art

// Chars: k outline/eye, c cream body, C light cream, g gold mane/tail,
//        t teal collar, w eye glint. '.' is transparent.
// Poses (idle / walking / falling / on the ground / saying hello) are traced
// from the team's pwny_pixelart.png reference sheet, cleaned up by hand and
// recoloured to the site palette.
const FRAMES = {
  idle: [
    ".........kk...kk........",
    "........kgk..kgk........",
    "......kgggggkkkkkk......",
    "......kgggggkccCck......",
    "......kgggcckccCck......",
    "......kggccccwkcck......",
    "......kggcccckkcCk......",
    "......kggcccccccCCk.....",
    "......kggccccccccCk.....",
    ".......kggccccccckk.....",
    "......kkggcccctttk......",
    ".....kggkcccccctttk.....",
    "....kggkccccccckkk......",
    "....kgkccccccccck.......",
    "..ggkkccccccccccck......",
    "..ggkccccccccccccck.....",
    "...gkcccccccccccck......",
    "....kcccccccccckk.......",
    ".....kcccck.kcccck......",
    ".....kcccck.kcccck......",
    ".....kcccck.kcccck......",
    ".....kcccck.kcccck......",
    ".....kcccck.kcccck......",
    ".....kkkkkk.kkkkkk......",
  ],
  blink: [
    ".........kk...kk........",
    "........kgk..kgk........",
    "......kgggggkkkkkk......",
    "......kgggggkccCck......",
    "......kgggcckccCck......",
    "......kggcccccCcck......",
    "......kggccccCCcCk......",
    "......kggcccccccCCk.....",
    "......kggccccccccCk.....",
    ".......kggccccccckk.....",
    "......kkggcccctttk......",
    ".....kggkcccccctttk.....",
    "....kggkccccccckkk......",
    "....kgkccccccccck.......",
    "..ggkkccccccccccck......",
    "..ggkccccccccccccck.....",
    "...gkcccccccccccck......",
    "....kcccccccccckk.......",
    ".....kcccck.kcccck......",
    ".....kcccck.kcccck......",
    ".....kcccck.kcccck......",
    ".....kcccck.kcccck......",
    ".....kcccck.kcccck......",
    ".....kkkkkk.kkkkkk......",
  ],
  walk_a: [
    ".........kk...kk........",
    "........kgk..kgk........",
    "......kgggggkkkkkk......",
    "......kgggggkccCck......",
    "......kgggcckccCck......",
    "......kggccccwkcck......",
    "......kggcccckkcCk......",
    "......kggcccccccCCk.....",
    "......kggccccccccCk.....",
    ".......kggccccccckk.....",
    "......kkggcccctttk......",
    ".....kggkcccccctttk.....",
    "....kggkccccccckkk......",
    "....kgkccccccccck.......",
    "..ggkkccccccccccck......",
    "..ggkccccccccccccck.....",
    "...gkcccccccccccck......",
    "....kcccccccccckk.......",
    "...kcccck....kcccck.....",
    "...kcccck....kcccck.....",
    "...kcccck....kcccck.....",
    "...kcccck....kcccck.....",
    "...kcccck....kcccck.....",
    "...kkkkkk....kkkkkk.....",
  ],
  walk_b: [
    ".........kk...kk........",
    "........kgk..kgk........",
    "......kgggggkkkkkk......",
    "......kgggggkccCck......",
    "......kgggcckccCck......",
    "......kggccccwkcck......",
    "......kggcccckkcCk......",
    "......kggcccccccCCk.....",
    "......kggccccccccCk.....",
    ".......kggccccccckk.....",
    "......kkggcccctttk......",
    ".....kggkcccccctttk.....",
    "....kggkccccccckkk......",
    "....kgkccccccccck.......",
    "..ggkkccccccccccck......",
    "..ggkccccccccccccck.....",
    "...gkcccccccccccck......",
    "....kcccccccccckk.......",
    ".....kcccck.kcccck......",
    ".....kcccck.kcccck......",
    ".....kcccck.kcccck......",
    ".....kcccck.kcccck......",
    ".....kcccck.kcccck......",
    ".....kkkkkk.kkkkkk......",
  ],
  fall: [
    "........................",
    "........................",
    "........................",
    "........................",
    "........................",
    "........................",
    "........................",
    ".........kk...kk........",
    "........kgk..kgk........",
    "......kgggggkkkkkk......",
    "......kgggggkccCck......",
    "......kgggcckccCck......",
    "......kggccccwkcck......",
    "......kggcccckkcCk......",
    "......kggcccccccCCk.....",
    "......kggccccccccCk.....",
    ".......kggccccccckk.....",
    "......kkggcccctttk......",
    ".....kggkcccccctttk.....",
    "....kggkccccccckkk......",
    "....kgkccccccccck.......",
    "..ggkkccccccccccck......",
    "kkkcccccccccccccccccckk.",
    "kkkcccccccccccccccccckkk",
  ],
  ground: [
    "........................",
    ".........kk...kk........",
    "........kgk..kgk........",
    "......kgggggkkkkkk......",
    "......kgggggkccCck......",
    "......kgggcckccCck......",
    "......kggccccwkcck......",
    "......kggcccckkcCk......",
    "......kggcccccccCCk.....",
    "......kggccccccccCk.....",
    ".......kggccccccckk.....",
    "......kkggcccctttk......",
    ".....kggkcccccctttk.....",
    "..ggkkggkccccccckkk.....",
    ".ggkcckgkccccccccck.....",
    ".gkccccccccccccccck.....",
    "gkccccccccccccccccck....",
    "gkccccccccccccccccck....",
    "gkccccccccccccccccck....",
    "gkccccccccccccccccck....",
    "gkccccccccccccccccck....",
    "kkcccccccccccccccccck...",
    "kkcccccccccccccccccck...",
    "kkkkkkkkkkkkkkkkkkkk....",
  ],
  hello: [
    ".........kk...kk........",
    "........kgk..kgk........",
    "......kgggggkkkkkk......",
    "......kgggggkccCck......",
    "......kgggcckccCck......",
    "......kggccccCcck.......",
    "......kggccccCCcCk......",
    "......kggcccccccCCk.....",
    "......kggccccccccCk.....",
    ".......kggccccccckk.kk..",
    "......kkggcccctttk.kck..",
    ".....kggkcccccctttkkck..",
    "....kggkccccccckkk.kck..",
    "....kgkccccccccck.kck...",
    "..ggkkccccccccccck......",
    "..ggkccccccccccccck.....",
    "...gkcccccccccccck......",
    "....kcccccccccckk.......",
    ".....kcccck.kcccck......",
    ".....kcccck.kcccck......",
    ".....kcccck.kcccck......",
    ".....kcccck.kcccck......",
    ".....kcccck.kcccck......",
    ".....kkkkkk.kkkkkk......",
  ],
};

const PALETTE = {
  k: '#2A3131', // near-black outline, from the Pwny photo
  c: '#CEA55D', // cream body, sampled from the Pwny photo
  C: '#E9D8AE', // light cream muzzle
  g: '#D9AD29', // gold mane/tail (--accent-gold)
  t: '#21A698', // teal collar (--accent-teal)
  w: '#DEE5E9', // eye glint
};

// One tiny offscreen canvas per frame, drawn once; guys blit from these.
let frameCanvases = null;

function buildFrames() {
  frameCanvases = {};
  for (const [name, rows] of Object.entries(FRAMES)) {
    const cv = document.createElement('canvas');
    cv.width = ART;
    cv.height = ART;
    const ctx = cv.getContext('2d');
    rows.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        const color = PALETTE[row[x]];
        if (color) {
          ctx.fillStyle = color;
          ctx.fillRect(x, y, 1, 1);
        }
      }
    });
    frameCanvases[name] = cv;
  }
}

// ---------------------------------------------------------------- platforms

// A platform is a walkable top edge, in document coordinates.
// The five .info-card bento tiles + the footer + the document floor.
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

  // The very bottom of the page always catches him.
  list.push({ y: document.documentElement.scrollHeight, left: -1e5, right: 1e5 });

  platforms = list;
}

let platforms = [];

// ---------------------------------------------------------------- the guy

class Guy {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.facing = 1;
    this.state = 'air'; // air | walk | idle | sit | hello | grabbed
    this.stateT = 0;
    this.nextDecision = 1.5 + Math.random() * 3;
    this.idleFor = 0;
    this.sitFor = 0;
    this.helloFor = 0;
    this.greeted = false;
    this.squashT = 0;
    this.stretchT = 0;
    this.frame = 'walk_a';
    this.lastFrame = null;
    this.frameT = 0;
    this.grabHistory = [];
    this.downT = 0;
    this.downX = 0;
    this.downY = 0;

    this.el = document.createElement('div');
    this.el.className = 'little-guy';
    this.el.setAttribute('aria-hidden', 'true');
    this.inner = document.createElement('div');
    this.inner.className = 'lg-inner';
    this.canvas = document.createElement('canvas');
    this.canvas.width = SIZE;
    this.canvas.height = SIZE;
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
      this.state = 'grabbed';
      this.stateT = 0;
    });

    this.el.addEventListener('pointermove', (e) => {
      if (this.state !== 'grabbed') return;
      const p = toDoc(e);
      this.x = p.x - SIZE / 2;
      this.y = p.y - SIZE / 2;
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
        this.stretchT = 0.1;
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
    return this.y + SIZE;
  }

  // The platform currently under his feet, if any.
  platformUnder() {
    const f = this.feet();
    for (const p of platforms) {
      if (Math.abs(p.y - f) < 3 && this.x + SIZE > p.left - EDGE && this.x < p.right + EDGE) {
        return p;
      }
    }
    return null;
  }

  supported() {
    return this.platformUnder() !== null;
  }

  clampX() {
    const maxX = document.documentElement.scrollWidth - SIZE - 8;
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
      this.stretchT = 0.1;
      this.state = 'air';
    } else if (p && r < 0.55) {
      const nearRight = Math.abs(this.x + SIZE - p.right) < 26;
      const nearLeft = Math.abs(this.x - p.left) < 26;
      if (nearRight || nearLeft) {
        this.state = 'sit';
        this.sitFor = 2.5 + Math.random() * 2.5;
        this.facing = nearRight ? 1 : -1;
      }
    }
    // otherwise: keep walking
  }

  land() {
    this.vy = 0;
    this.vx = 0;
    this.squashT = 0.12;
    this.stateT = 0;
    this.frame = 'walk_a';
    this.frameT = 0;
    this.nextDecision = 0.8 + Math.random() * 2;

    // First landing after spawning: he waves hello, then walks off.
    if (!this.greeted) {
      this.greeted = true;
      this.state = 'hello';
      this.helloFor = 1.4;
      return;
    }
    this.state = 'walk';
  }

  update(dt) {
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
          for (const p of platforms) {
            if (
              p.y >= prevFeet - 0.5 &&
              p.y <= f &&
              this.x + SIZE > p.left - EDGE &&
              this.x < p.right + EDGE &&
              (landY === null || p.y < landY)
            ) {
              landY = p.y;
            }
          }
          if (landY !== null) {
            this.y = landY - SIZE;
            if (this.vy > BOUNCE_V) {
              // hard fling landing: bounce once
              this.vy = -this.vy * 0.35;
              this.squashT = 0.12;
            } else {
              this.land();
            }
          }
        }
        break;
      }

      case 'walk': {
        this.vx = this.facing * WALK_SPEED;
        this.x += this.vx * dt;
        if (!this.supported()) {
          this.state = 'air';
          break;
        }
        if (this.stateT > this.nextDecision) this.decide();
        this.clampX();
        break;
      }

      case 'idle': {
        if (!this.supported()) {
          this.state = 'air';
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
        } else if (this.stateT > this.helloFor) {
          this.state = 'walk';
          this.stateT = 0;
          this.nextDecision = 1.5 + Math.random() * 3;
        }
        break;
      }

      case 'sit': {
        if (!this.supported()) {
          this.state = 'air';
        } else if (this.stateT > this.sitFor) {
          this.state = 'walk';
          this.stateT = 0;
          this.nextDecision = 1.5 + Math.random() * 3;
        }
        break;
      }
    }
  }

  render(dt) {
    // Frame choice per state.
    if (this.state === 'walk') {
      this.frameT += dt;
      if (this.frameT > 0.13) {
        this.frameT = 0;
        this.frame = this.frame === 'walk_a' ? 'walk_b' : 'walk_a';
      }
    } else if (this.state === 'air' || this.state === 'grabbed') {
      this.frame = 'fall';
    } else if (this.state === 'sit') {
      this.frame = 'ground';
    } else if (this.state === 'hello') {
      this.frame = 'hello';
    } else {
      // idle: standing frame, with a blink once in a while
      const phase = this.stateT % 2.4;
      this.frame = phase > 0.9 && phase < 1.05 ? 'blink' : 'idle';
    }

    // Only repaint the sprite when the frame actually changed.
    if (this.frame !== this.lastFrame) {
      this.lastFrame = this.frame;
      this.ctx.clearRect(0, 0, SIZE, SIZE);
      this.ctx.drawImage(frameCanvases[this.frame], 0, 0, SIZE, SIZE);
    }

    // Squash / stretch (landing and jumps), then place him.
    let sx = 1;
    let sy = 1;
    if (this.squashT > 0) {
      this.squashT = Math.max(0, this.squashT - dt);
      const k = this.squashT / 0.12;
      sx = 1 + 0.22 * k;
      sy = 1 - 0.22 * k;
    } else if (this.stretchT > 0) {
      this.stretchT = Math.max(0, this.stretchT - dt);
      const k = this.stretchT / 0.1;
      sx = 1 - 0.15 * k;
      sy = 1 + 0.15 * k;
    }
    this.inner.style.transform = `scaleX(${this.facing * sx}) scaleY(${sy})`;
    this.el.style.transform = `translate3d(${Math.round(this.x)}px, ${Math.round(this.y)}px, 0)`;
  }

  // Reduced motion: place once, no loop.
  placeStatic() {
    const p = platforms[0];
    if (p) {
      this.x = p.left + 40;
      this.y = p.y - SIZE;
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
    if (best) this.y = best.y - SIZE;
    this.clampX();
    this.render(0);
  }
}

// ---------------------------------------------------------------- loop + API

const guys = [];
let rafId = null;
let lastT = 0;
let listenersBound = false;

function loop(t) {
  rafId = requestAnimationFrame(loop);
  const dt = Math.min((t - lastT) / 1000, 0.05);
  lastT = t;
  if (document.hidden) return;
  for (const g of guys) {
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

function bindListeners() {
  if (listenersBound) return;
  listenersBound = true;

  window.addEventListener('resize', () => {
    computePlatforms();
    for (const g of guys) {
      g.clampX();
      if (REDUCED) g.resnap();
    }
  });
}

/**
 * Spawn one Pixel Pwny. Safe to call repeatedly; capped at MAX_GUYS.
 * Falls in from above the About card (or sits still under reduced motion).
 */
export function spawnLittleGuy() {
  if (!frameCanvases) {
    buildFrames();
    computePlatforms();
    bindListeners();
  }

  if (guys.length >= MAX_GUYS) return;

  const g = new Guy(0, 0);
  guys.push(g);

  const about = platforms[0];
  if (REDUCED) {
    g.placeStatic();
    return;
  }

  // Drop in from above the About card, at a random spot along it.
  const x = about ? about.left + Math.random() * Math.max(about.right - about.left - SIZE, 40) : 80;
  g.x = x;
  g.y = (about ? about.y : 300) - 260 - Math.random() * 80;
  g.state = 'air';
  g.render(0);
  ensureLoop();
}
