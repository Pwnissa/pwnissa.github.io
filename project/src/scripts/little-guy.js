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
 *  - the bottom of the screen is solid ground: he can never fall below it, and
 *    scrolling presses him onto it (flat on the ground) when it lifts into him
 *  - left alone: he walks, idles, waves hello at random, hops from tile to
 *    tile, lies down on tile edges, and faceplants for a moment when a fall
 *    (or a fling) was too hard
 *
 * prefers-reduced-motion: he spawns on a card in a static hello pose and does
 * not animate. The loop is skipped entirely; rAF naturally stops when the
 * tab is hidden.
 */

import '../styles/little-guy.css';

// ---------------------------------------------------------------- constants

const ART = 32;          // sprite grid, in art pixels
const SCALE = 2;          // art pixel -> CSS pixel
const SIZE = ART * SCALE; // 64px guy (keep in sync with .little-guy in little-guy.css)
const MAX_GUYS = 4;

const GRAVITY = 2200;     // px/s^2
const TERMINAL = 1400;    // max fall speed, px/s
const WALK_SPEED = 55;    // px/s
const HOP_V = 330;        // random hop while walking
const JUMP_V = 430;       // click jump
const BOUNCE_V = 700;     // landing faster than this bounces
const FLING_MAX = 1600;   // throw speed clamp, px/s
const EDGE = 14;          // px of platform-edge forgiveness when standing
const STUN_V = 1000;     // landing faster than this leaves him flat on the ground

// Animation cycles from the reference sheets (see FRAMES).
const WALK_CYCLE = ['walk_0', 'walk_1', 'walk_2', 'walk_3', 'walk_4', 'walk_5'];
const HI_CYCLE = ['hi_0', 'hi_1', 'hi_2', 'hi_3', 'hi_4', 'hi_5'];

const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------------------------------------------------------------- pixel art

// Chars: k outline/hooves/eyes, d shading+mane, c cream body, C light.
//        '.' is transparent.
// Poses (idle / walking / falling / on the ground / saying hello) are traced
// from the team's pwny_pixelart.png reference sheet, cleaned up by hand and
// recoloured to the site palette.
const FRAMES = {
  walk_0: [
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "..................kk.CCCkk......",
    "..................kddCCCdk......",
    "..................kddCCCCd......",
    ".................CdddddCCC......",
    ".................CCddddccd......",
    "................CCCkdccccdk.....",
    ".................Cdkcckdcdk.....",
    "..............CCCCdkcckdddkk....",
    "...............CCdccccccddcdk...",
    "...............CCdccdddkddcdk...",
    ".......C..kkkkddddccddkkddddk...",
    "......CCCkkkkkkkkcccddkkkdddk...",
    ".....CCCdddCCddddccccdkkkkkd....",
    "....CCCddddCCddddcccccdk........",
    "....CCCkdccdCCCddcccccdk........",
    "....CCCkdccccdkdccccccdk........",
    "...CCCCkdcccddkccccccdd.........",
    "...CCC.dcccdddkddcccdddk........",
    "....C.kdccdkkkkkkkccddddk.......",
    "......kddddkkkkddddcckddk.......",
    ".....kdckd.kkdk..dkcckddd.......",
    ".....kdck..kkdkk..kdddkk........",
    ".....kkkk...kkkk..kkdCk.........",
    ".....kkkk...kkkk...kkkk.........",
  ],
  walk_1: [
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    ".................kk.CCC.k.......",
    ".................kddCCCCk.......",
    ".................kdddCCCd.......",
    "................CdddddCCC.......",
    "................CCCddcccc.......",
    "...............CCCkdccccck......",
    "................Cdkdcdkcck......",
    "..............CCCdkdddkcckk.....",
    "...............Cdccddcccccck....",
    "..............CCdccddkkddcck....",
    "......CC.kkkkkdddccddkkkccck....",
    ".....CCCdddkkkddcccddkkddddk....",
    "....CCCCddddddddccccddk.kkk.....",
    "...CCCddccddddddcccccdk.........",
    "...CCCddcccddCCdcccccdk.........",
    "..CCCCddccccdkdccccccdk.........",
    "..CCCCddccccdkccccccddk.........",
    "...CC.kdcccddkdddccddddk........",
    ".....kkccdkkkkkkdcckkddkk.......",
    ".....kdckkddk..kdcdd.ddkk.......",
    ".....kddkkddk..kdck.kkkk........",
    ".....kddkkddk..kcck.kkkk........",
    ".....kkkk.kkkk.kddk..kk.........",
    "......kk..kkkk..kkk.............",
  ],
  walk_2: [
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    ".................kkk.CC.k.......",
    ".................kkdCCCCk.......",
    ".................kdddCCCd.......",
    ".................dddddCCC.......",
    "................CCddddccd.......",
    "...............CCCddccccck......",
    "................Cckdcdkcck......",
    "..............CCCckdddkcckk.....",
    "..............CCCccdddccccckd...",
    "..............CCdccddddkdcckd...",
    "......CC.kkkkkdddccddkkkddckd...",
    ".....CCC.kkkkkkddcccdkkkdddk....",
    "....CCCCkcdCddddccccddk.kkk.....",
    "...CCCdkccddddddcccccdk.........",
    "...CCCdkcccddCddcccccdk.........",
    "..CCCCdkcccddkdccccccdk.........",
    "...CCCdkccccdkdccccccd..........",
    "...CCdddcccddkdddccccd..........",
    ".....ddcccddkkkkkkdcccd.........",
    ".....dccdkkddkkkkkddccdd........",
    "....kddd..kddk...dddkcck........",
    "....kddd...dddk.kdddkdddk.......",
    "....kkk....kkkk.kkk..kddk.......",
    "....kkk.....kkk.kk....kkk.......",
  ],
  walk_3: [
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "..................kk.CC.k.......",
    ".................dddCCCCk.......",
    ".................ddddCCCd.......",
    ".................CddddCCC.......",
    "................CCddkcccd.......",
    "...............CCCdkccccckd.....",
    "................CCdkccccckd.....",
    "..............CCCCdkcckcckkd....",
    "..............CCcddddddcddcdd...",
    "..............CCddcddddkddcdk...",
    "......CC.dkkkkdddcccdkkkddcdk...",
    ".....CCC.dkkkkkddcccdkkkddddk...",
    "....CCCCkcdCddddccccddk.kkk.....",
    "...CCCCkccddddddcccccdk.........",
    "...CCCCkcccddCCCcccccck.........",
    "...CCCCkccccdddccccccck.........",
    "..CCCC.kccccdddccccccdd.........",
    "...CCC.dcccdddddddccckd.........",
    ".......dccckkkkkkkdcckd.........",
    "......kccckkkkkkkkddddd.........",
    "......dcdkkdk....dddddd.........",
    "......dcdkkdkk..kkdddddk........",
    "......kCdk.kkk..kkkkkddkk.......",
    "......kkkk.kkk...kkk.kkkk.......",
  ],
  walk_4: [
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "..................kk.CCCdd......",
    "..................kddCCCdd......",
    "..................kddCCCCd......",
    "..................dddddCCC......",
    ".................CCddddccc......",
    "................CCCkdccccdk.....",
    ".................Cdkcckdcdk.....",
    "..............CCCCdkcckdddkd....",
    "...............CCddddcccddcdk...",
    "...............CCdcddddkddcdk...",
    ".......C..kkkkddddccddkkddddk...",
    "......CCCkkkkkkkkcccddkkddddk...",
    ".....CCCdddCCddddccccdkkdkkd....",
    "....CCCkdddCCddddccccckk........",
    "....CCCkdcccCCCddcccccdk........",
    "....CCCkdccccdkdccccccdk........",
    "...CCCCkdccccdkccccccdd.........",
    "...CCC..dcccddkdddccckd.........",
    "....C...dccddkkkkkdcckd.........",
    ".......ddcckkkkkkkkdcdd.........",
    "........kcckk...kkkdcd..........",
    "........kdcdk...kkkdCd..........",
    "........kkCdk...kkkkkk..........",
    "........kkkkk...kkkkk...........",
  ],
  walk_5: [
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "..................kk.CC.k.......",
    "..................kdCCCCk.......",
    "..................dddCCCd.......",
    ".................CddddCCC.......",
    "................CCddkcccd.......",
    "...............CCCddccccckd.....",
    "................CCddccccckd.....",
    "..............CCCcddccccckk.....",
    "..............CCCddddccckdckk...",
    "..............CCcccddddkddckk...",
    "......CC.kkkkkdddcccdkkkddckk...",
    ".....CCCdkkkkkkddcccdkkkdddk....",
    "....CCCCdcdCddddccccddk.kkk.....",
    "...CCCdkccddddddcccccdk.........",
    "...CCCdkcccddCCCcccccck.........",
    "...CCCdkcccddkdccccccck.........",
    "..CCCCdkccccdkdccccccddd........",
    "..CCCCddcccddkdddcccddddk.......",
    "...CC.dccckkkkkkkdcckkddk.......",
    ".....kccdddddkkkkkcck.kdk.......",
    "....kdcdd.dddk...kcckkkdk.......",
    "....kdcd...kddk..dccdkkk........",
    "....kdkk...kkkk...kdkkkk........",
    "....kkk.....kkk...kkkk..........",
  ],
  hi_0: [
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "..................kk.CCCkk......",
    "..................kddCCCdk......",
    "..................kddCCCCd......",
    ".................CdddddCCC......",
    ".................CCdkddccd......",
    "................CCCkcccccdk.....",
    ".................Cdkcckdcdk.....",
    "..............CCCCdkcckdddkk....",
    "...............CCdcccccdddcdk...",
    "...............CCdcccdddddcdk...",
    "......CC..kkkkddddccckkkkdddk...",
    "......CCCkkkkkkkkccccdkkkdddk...",
    ".....CCCdddCCddddccccdkkkkkk....",
    "....CCCkdddCCddddccccdkk........",
    "....CCCkdccdCCCddcccccdk........",
    "....CCCkdccccdkdccccccdk........",
    "...CCCCkdcccddkccccccdk.........",
    "...CCC.kdcccddkddcccddk.........",
    "....C..dcccddkkkkccddkk.........",
    "......kdcddddkkkkcckddk.........",
    "......kdcddddk..kcckddk.........",
    "......kdcd.dddk.kccdddkk........",
    "......kdCkkkkkk.kkCdkkkk........",
    ".......kkkkkkk...kkkkkk.........",
  ],
  hi_1: [
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    ".................kk.CCC.k.......",
    ".................kkdCCCdk.......",
    ".................kddCCCCd.......",
    "................CdddddCCC.......",
    "................CCcddcccd.......",
    "...............CCCkddcccck......",
    "................Cckddkccck......",
    "..............CCCckddkccckk.....",
    "..............CCdccddcccccck....",
    "..............CCdccddddddcck....",
    "......C..kkkkkdddccddkkkccck....",
    ".....CCCkkkkkkkkccccdkkkdddk....",
    "....CCCCdcdCddddccccddk.kkk.....",
    "...CCCcdccddddddcccccdk.........",
    "...CCCddcccddCddcccccdk.........",
    "...CCCddccccdkdccccccddk........",
    "..CCCCddccccckccccccdddddd......",
    "..CCCC.dcccddkdddccckkdddd......",
    "...CC.ddccdkkkkkkccck.kddk......",
    "......dccddkkkkkkdcck.kkdk......",
    "......dcdddddd...kccd.kkk.......",
    "......dcdk.kddk..kdddd.kk.......",
    "......kkkk..kkkk..kddk..........",
    "......kkkk..kkk...kkkk..........",
  ],
  hi_2: [
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "...............kk.CCC.kk........",
    "...............kddCCCCdkk.......",
    "...............kddCCCCCkd.......",
    "...............dddddCCCk........",
    "..............CCdcccccdd........",
    ".............CCCdcccccdd........",
    "..............CCdkkcccdkk.......",
    "............CCCCkccccccccd......",
    "............CCCCdddddccccd......",
    ".............CCccddddddddd......",
    ".............CCcccdkddddd.......",
    "......CCdkkkkkkkccdddddk.kkkk...",
    ".....CCCdddCddddcccdddk.ddkkk...",
    "...CCCCdddCCddddcccccdddccdk....",
    "...CCCCkcccCCCCdccccccddccd.....",
    "...CCCCkccccCCCcccccccdddd......",
    "...CCCCkccccdkcccccccdkkk.......",
    "...CCC.kcccddkccccccddk.........",
    "...CC..kcccdkkdddccck...........",
    "......kccddkkkkkkccck...........",
    "......dcdkkkddk.kdcck...........",
    "......dddk.dddk..kccd...........",
    "......kddk..kkk..kdCkk..........",
    "......kkkk..kkk..dkkkk..........",
  ],
  hi_3: [
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "..............kk.CCC..kd........",
    "..............kkdCCCCCkk........",
    "..............kcdCCCCCdk........",
    "..............dddddCCCdd........",
    "..............Cdccccccd.........",
    ".............CCddddcccdk........",
    ".............CCdddkcddkk........",
    "............CCCdddcddcccd.C.....",
    "............CCCdddkddcccd.C.....",
    ".............CCdddkdddddd..C....",
    "............CCCdddkdddkk........",
    "......CCkkkkkkkkccdddddd.kkk....",
    "....CCCCddCdddddccddddd.kdkk....",
    "...CCCCdddCCddddcccccdddccdk....",
    "...CCCCkcccCCCCcccccccddccd.....",
    "...CCCCkccccCCCcccccccdddd......",
    "..CCCCCkccccdkccccccddkkd.......",
    "..CCCC.kcccddkcccccdddk.........",
    "...CC.dkcccdkkdddcckk...........",
    "......kccddkkkkkkcckk...........",
    "......dcddddddk.kdcdd...........",
    "......ddd..dddk..dccd...........",
    "......kddk..kkk..kdCkk..........",
    "......kkkk..kkk..kkkkk..........",
  ],
  hi_4: [
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "...............kk.CCC.kk........",
    "..............kkddCCCCdk........",
    "..............kdddCCCCCk........",
    "..............dddddCCCCk........",
    "..............Cddcccccdk........",
    ".............CCCdcccccck........",
    "..............CCdkdcdcdkd.......",
    "............CCCddccdccccdk......",
    "............CCCcdddddcccck......",
    "..............Cccddddddddd......",
    ".............CCcdcddddddd.kk....",
    "......CCCkkkkkkkcddddddd.kkkk...",
    ".....CCCCddCddddcccddddddcdkk...",
    "....CCCddddCddddccccdddddcdd....",
    "....CCCddccCCCCdcccccdddddd.....",
    "....CCCddcccCCCccccccddddd......",
    "...CCCCddcccdddccccccdkk........",
    "...CCCCkdccddkdccccddd..........",
    "....CC.kdccdkkdddccdd...........",
    "......kdccdkkkkkkccdd...........",
    "......kccdkkkdk.ddddd...........",
    "......kdcd..kddk.ddddk..........",
    "......kkCkk.kkkk.dkCkk..........",
    ".......kkkk.kkkk..kkkk..........",
  ],
  hi_5: [
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "..................kk.CC.k.......",
    "..................kdCCCCk.......",
    "..................dddCCCd.......",
    ".................CddddCCC.......",
    "................CCddddccd.......",
    "...............CCCddccccckd.....",
    "................CCddccccckd.....",
    "..............CCCCddccccckk.....",
    "..............CCCccddcccddckk...",
    "..............CCcccddddkddckk...",
    "......CC.kkkkkdddcccdkkkddckk...",
    ".....CCCdkkkkkkddcccdkkkdddk....",
    "....CCCCkcdCddddccccddk.kkk.....",
    "...CCCCkccddddddcccccdk.........",
    "...CCCCkcccddCCCcccccck.........",
    "...CCCdkccccdddccccccck.........",
    "..CCCCdkccccdddccccccdk.........",
    "..CCCCdkcccdddddcccdddk.........",
    "...CC.ddccddkkkkdccdddk.........",
    "......dccdddkkkkdcddddk.........",
    "......kcdkdddd..dcdkddk.........",
    "......dddkdddk..dcckdkk.........",
    "......kddkkkkk..kdCkkkk.........",
    "......kkkk.kkk..kkkkkkk.........",
  ],
  idle_a: [
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "..................kk.CCCkk......",
    "..................kddCCCdk......",
    "..................kddCCCCd......",
    ".................CdddddCCC......",
    ".................CCdcccccd......",
    "................CCCkcccccdk.....",
    ".................Cdkcckdcdk.....",
    "..............CCCCdkcckdddkk....",
    "...............CCdcccccdddcdk...",
    "...............CCdccdddddccdk...",
    "......CC..kkkkddddccckkkdccdk...",
    "......CCCkkkkkkkkccccdkkkdddk...",
    ".....CCCddcCCddddccccdkkkkkk....",
    "....CCCkddcCCddddcccccdk........",
    "....CCCkccccCCCddcccccdk........",
    "....CCCkdccccdkdccccccdk........",
    "...CCCCkdccccdkccccccdk.........",
    "...CCC.kdcccddkddcccddk.........",
    "....C..dcccddkkkkccdddk.........",
    "......kccddddkkkkcckddk.........",
    "......kcckkddk..kcckddk.........",
    "......kccd.dddk.kccdddkk........",
    "......kdCkkkkkk.kkCdkkkk........",
    ".......kkkkkkk...kkkkkk.........",
  ],
  idle_b: [
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "..................kk.CCCkk......",
    "..................kkkCCCdk......",
    "..................kdddCCCC......",
    ".................CCdddcCCC......",
    "................CCCddccccd......",
    "...............CCCCkcccccdk.....",
    "...............CCCdkcckdcdk.....",
    "..............CCCcdkcckdddkk....",
    "...............CCdccccccddcdk...",
    "......CC.dkkkkkdddccddkkddcdk...",
    ".....CCCCdkkkkkddcccddkkddcdk...",
    "....CCCCkcdCCddddcccddkkddddk...",
    "...CCCCkccdCCddddcccddk.dkkd....",
    "...CCCCkcccdCCCdcccccck.........",
    "...CCCCkccccddddcccccck.........",
    "...CCCCkccccddddcccccdk.........",
    "...CCC.kcccddkkddccddk..........",
    "..CCC..dcccddkkkdcckkk..........",
    "......kccddddkkkdcckkk..........",
    "......kccddddk..dcckdk..........",
    "......kccddddkk.kcckdkk.........",
    "......kdCk.kkkk.kdCkkkk.........",
    ".......kkk.kkk..kkkkkkk.........",
  ],
  fall: [
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    ".................dd.....C.......",
    "................dkkd.CCCCC......",
    "...............ddcckd.CCCCC.....",
    "..............kddcckkcCCCCC.....",
    ".......C......kdccckccCCCCCkk...",
    "......CC.C.....dkkkkcCkddddkk...",
    "......CCCC.....ddkkkc..Cdddk....",
    "......CCCCC.....ddkddcccdddC....",
    "......CCCCCC.....kkdddddddCC....",
    "......CCCCddkd....kdddddddCC....",
    ".......CCCddkkkkkddccccddCCC....",
    "....kdd.ddddddkkkdcccccddCC.....",
    "...kkddddccddCdddcccccdddCC.....",
    "..kkCccccccddCddcccccdddd.......",
    "..kkdcccccccdddccccccdkdd.......",
    "....kkkccccdddccccccddkdddkk....",
    ".......kkkdkdddddccckkkkkkkk....",
    "........kdkkkkdddkcccdk.kkk.....",
    ".......kddkkkkkkkkkccdd.........",
    ".......kkkk........kddkk........",
    ".......kkk.........kkkkk........",
    "...................kkkk.........",
  ],
  grounded: [
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................CCCCCC..........",
    "........kkkkkkkCCCCCCCCC........",
    ".....CCddddddkkkkddCCCdkk.......",
    "....CCddddddddkccccdddddkk......",
    "...CCddccdCCCkkkddcccddkk.......",
    "....Ckdccckkccddddkccckk........",
    "...kkccccckcccddddccckkkk.......",
    ".kkkccccddddccddddkcccccdddkk...",
    ".kkkdddkkkdddddkkkkcccccdkkkk...",
    "........kkkCddkkkkkdccccdkk.....",
    "........kkkkkd.....kkkkkk.......",
  ],
  ground: [
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    ".....................kkk........",
    ".................CCCCddckCCkk...",
    "........dkkkkkkkdCCCCCdddCCdk...",
    ".......kdddCddddddCCCCdcddCCC...",
    ".....CddccCCddddcccccddcccdCC...",
    "....CCddcccCCCCdcccccddccccdk...",
    "...CCddcccdddCCccccccddckcckkkd.",
    "...CCddcccdddddccccdddddccccccdk",
    "..CCCddccckkdkddcccdddddcccccckk",
    ".CCCCddccccCdkdddcccdkddkkkccckk",
    ".CCCCCkkdddCkkkkdcccdkkkkkkkkkd.",
    "..........kkkk.kkkkkk...........",
  ],
};

const PALETTE = {
  k: '#2A3131', // outline, hooves, eyes
  d: '#A8793F', // shading and mane
  c: '#CEA55D', // cream body, sampled from the Pwny photo
  C: '#E9D8AE', // light highlights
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

// ---------------------------------------------------------------- the guy

class Guy {
  constructor(x, y) {
    this.x = x;
    this.y = y;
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
    this.squashT = 0;
    this.stretchT = 0;
    this.frame = 'walk_0';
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

  // The platform currently under his feet, if any (tiles, footer, screen floor).
  platformUnder() {
    const f = this.feet();
    for (const p of [...platforms, floor]) {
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

  land(impact) {
    this.vy = 0;
    this.vx = 0;
    this.squashT = 0.12;
    this.stateT = 0;
    this.frameT = 0;
    this.nextDecision = 0.8 + Math.random() * 2;

    // Fell from too high: he stays flat on the ground for a moment.
    if (impact > STUN_V) {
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
        if (gap >= -4 && gap <= 170 && q.y >= p.y - 64 && q.y <= p.y + 110) {
          if (!best || q.left < best.left) best = q;
        }
      } else {
        const gap = p.left - q.right;
        if (gap >= -4 && gap <= 170 && q.y >= p.y - 64 && q.y <= p.y + 110) {
          if (!best || q.right > best.right) best = q;
        }
      }
    }
    return best;
  }

  hopTo(target) {
    const tx = target.left + Math.min((target.right - target.left) / 2, 48);
    const dx = tx - this.x;
    // Jump hard enough to rise above the target, then let the arc carry him.
    const rise = Math.max(0, this.y + SIZE - target.y);
    const vJump = Math.max(JUMP_V, Math.sqrt(2 * GRAVITY * (rise + 12)));
    this.vx = Math.max(70, Math.min(280, dx / 0.45));
    this.vy = -vJump;
    this.stretchT = 0.1;
    this.state = 'air';
    this.stateT = 0;
  }

  update(dt) {
    // The screen bottom is solid: if scrolling lifted the floor past him
    // (or he ended up below it), he gets pressed onto it, flat on the ground.
    if (this.state !== 'grabbed' && this.feet() > floor.y + 1) {
      this.y = floor.y - SIZE;
      this.vx = 0;
      this.vy = 0;
      if (this.state !== 'stunned') {
        this.state = 'stunned';
        this.stateT = 0;
        this.frameT = 0;
        this.stunFor = 0.6;
        this.squashT = 0.12;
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
              this.x + SIZE > p.left - EDGE &&
              this.x < p.right + EDGE &&
              (landY === null || p.y < landY)
            ) {
              landY = p.y;
            }
          }
          if (landY !== null) {
            this.y = landY - SIZE;
            const impact = this.vy;
            if (impact > BOUNCE_V && impact <= STUN_V) {
              // hard fling landing: bounce once
              this.vy = -this.vy * 0.35;
              this.squashT = 0.12;
            } else {
              this.land(impact);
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
          this.stateT = 0;
          break;
        }
        // At a tile edge: hop across to a neighbouring tile instead of
        // walking off it, when there is one within reach.
        const p = this.platformUnder();
        if (p && p.right < 1e4) {
          const edgeDist = this.facing > 0 ? p.right - (this.x + SIZE) : this.x - p.left;
          if (edgeDist < 10) {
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
        } else if (this.stateT > this.stunFor && this.state === 'stunned') {
          this.getUp();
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
    // Frame choice per state. Cycles (walk, hello, idle) advance frameT and
    // pick from their frame list; the rest are single poses.
    if (this.state === 'walk') {
      this.frameT += dt;
      this.frame = WALK_CYCLE[Math.floor(this.frameT / 0.09) % WALK_CYCLE.length];
    } else if (this.state === 'hello') {
      this.frameT += dt;
      this.frame = HI_CYCLE[Math.floor(this.frameT / 0.12) % HI_CYCLE.length];
    } else if (this.state === 'air' || this.state === 'grabbed') {
      this.frame = 'fall';
    } else if (this.state === 'stunned') {
      this.frame = 'grounded';
    } else if (this.state === 'sit') {
      this.frame = 'ground';
    } else {
      // idle: alternate the two idle poses for a bit of life
      this.frameT += dt;
      this.frame = Math.floor(this.frameT / 0.4) % 2 === 0 ? 'idle_a' : 'idle_b';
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
  updateFloor();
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
    updateFloor();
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
    updateFloor();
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
