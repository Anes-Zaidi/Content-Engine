/**
 * Emits programmatic placeholder pose-pair SVGs into public/characters/.
 * These stand in for real Midjourney-generated character art (see the
 * vault's Content System doc). Swap in real art later by dropping
 * identically-named files into public/characters/ — no code changes.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { colors } from '../src/remotion/theme/tokens.ts';

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT_DIR = join(__dirname, '..', 'public', 'characters');

const HEAD = colors.unlockGold;
const OUTLINE = colors.voidInk;
const LIMB_WIDTH = 26;
const TORSO_WIDTH = 34;
const OUTLINE_WIDTH = 6;

function limb(x1: number, y1: number, x2: number, y2: number, width = LIMB_WIDTH) {
  return [
    `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${OUTLINE}" stroke-width="${width + OUTLINE_WIDTH}" stroke-linecap="round" />`,
    `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${HEAD}" stroke-width="${width}" stroke-linecap="round" />`,
  ].join('\n  ');
}

function head(cx: number, cy: number, r = 32) {
  return [
    `<circle cx="${cx}" cy="${cy}" r="${r + OUTLINE_WIDTH / 2}" fill="${OUTLINE}" />`,
    `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${HEAD}" />`,
  ].join('\n  ');
}

function joint(cx: number, cy: number, r = LIMB_WIDTH / 2) {
  return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${HEAD}" stroke="${OUTLINE}" stroke-width="${OUTLINE_WIDTH}" />`;
}

function svg(body: string): string {
  return `<svg viewBox="0 0 400 400" xmlns="http://www.w3.org/2000/svg">
  ${body}
</svg>
`;
}

const poses: Record<string, string> = {
  // --- squat: upright standing (top of the rep) ---
  'squat-good-top': svg(
    [
      limb(185, 215, 180, 340, LIMB_WIDTH), // left leg
      limb(215, 215, 220, 340, LIMB_WIDTH), // right leg
      limb(172, 120, 140, 220, LIMB_WIDTH), // left arm
      limb(228, 120, 260, 220, LIMB_WIDTH), // right arm
      `<rect x="163" y="103" width="74" height="114" rx="26" fill="${OUTLINE}" />`,
      `<rect x="167" y="107" width="66" height="106" rx="22" fill="${HEAD}" />`,
      head(200, 70),
    ].join('\n  '),
  ),
  // --- squat: hips low, knees bent (bottom of the rep) ---
  'squat-good-bottom': svg(
    [
      limb(183, 270, 140, 320, LIMB_WIDTH), // left thigh
      limb(140, 320, 175, 345, LIMB_WIDTH), // left shin
      joint(140, 320),
      limb(217, 270, 260, 320, LIMB_WIDTH), // right thigh
      limb(260, 320, 225, 345, LIMB_WIDTH), // right shin
      joint(260, 320),
      limb(172, 195, 120, 230, LIMB_WIDTH), // left arm, forward for balance
      limb(228, 195, 280, 230, LIMB_WIDTH), // right arm, forward for balance
      `<rect x="163" y="183" width="74" height="94" rx="24" fill="${OUTLINE}" />`,
      `<rect x="167" y="187" width="66" height="86" rx="20" fill="${HEAD}" />`,
      head(200, 150),
    ].join('\n  '),
  ),
  // --- pushup: arms extended, body straight (top of the rep) ---
  'pushup-good-top': svg(
    [
      limb(150, 185, 70, 195, LIMB_WIDTH), // legs, roughly flat
      `<rect x="65" y="188" width="16" height="14" rx="4" fill="${HEAD}" stroke="${OUTLINE}" stroke-width="${OUTLINE_WIDTH}" />`,
      limb(272, 168, 150, 185, TORSO_WIDTH), // torso
      limb(265, 180, 255, 280, LIMB_WIDTH), // supporting arm
      head(300, 150),
    ].join('\n  '),
  ),
  // --- pushup: chest lowered, arms bent (bottom of the rep) ---
  'pushup-good-bottom': svg(
    [
      limb(150, 225, 70, 215, LIMB_WIDTH), // legs, roughly flat
      `<rect x="65" y="208" width="16" height="14" rx="4" fill="${HEAD}" stroke="${OUTLINE}" stroke-width="${OUTLINE_WIDTH}" />`,
      limb(272, 205, 150, 225, TORSO_WIDTH), // torso, lowered
      limb(265, 215, 268, 278, LIMB_WIDTH), // bent supporting arm
      head(300, 190),
    ].join('\n  '),
  ),
  // --- squat mistake: knees caving inward (knock-kneed) ---
  'squat-bad-knees': svg(
    [
      limb(183, 235, 198, 290, LIMB_WIDTH), // left thigh, knee pulled toward center
      limb(198, 290, 170, 345, LIMB_WIDTH), // left shin, kicks back out to the foot
      joint(198, 290),
      limb(217, 235, 202, 290, LIMB_WIDTH), // right thigh, knee pulled toward center
      limb(202, 290, 230, 345, LIMB_WIDTH), // right shin, kicks back out to the foot
      joint(202, 290),
      limb(172, 175, 145, 260, LIMB_WIDTH), // left arm
      limb(228, 175, 255, 260, LIMB_WIDTH), // right arm
      `<rect x="163" y="163" width="74" height="80" rx="22" fill="${OUTLINE}" />`,
      `<rect x="167" y="167" width="66" height="72" rx="18" fill="${HEAD}" />`,
      head(200, 130),
    ].join('\n  '),
  ),
  // --- squat mistake: shallow / quarter depth (barely bending) ---
  'squat-bad-shallow': svg(
    [
      limb(183, 233, 160, 270, LIMB_WIDTH), // left thigh, mild bend
      limb(160, 270, 175, 345, LIMB_WIDTH), // left shin
      joint(160, 270),
      limb(217, 233, 240, 270, LIMB_WIDTH), // right thigh, mild bend
      limb(240, 270, 225, 345, LIMB_WIDTH), // right shin
      joint(240, 270),
      limb(172, 175, 140, 210, LIMB_WIDTH), // left arm, slightly forward
      limb(228, 175, 260, 210, LIMB_WIDTH), // right arm, slightly forward
      `<rect x="163" y="163" width="74" height="80" rx="22" fill="${OUTLINE}" />`,
      `<rect x="167" y="167" width="66" height="72" rx="18" fill="${HEAD}" />`,
      head(200, 130),
    ].join('\n  '),
  ),
  // --- squat mistake: rounded back (hunched forward under load) ---
  'squat-bad-rounded-back': svg(
    [
      limb(183, 270, 145, 320, LIMB_WIDTH), // left thigh
      limb(145, 320, 178, 345, LIMB_WIDTH), // left shin
      joint(145, 320),
      limb(217, 270, 255, 320, LIMB_WIDTH), // right thigh
      limb(255, 320, 222, 345, LIMB_WIDTH), // right shin
      joint(255, 320),
      limb(178, 210, 130, 245, LIMB_WIDTH), // left arm, hanging forward
      limb(222, 210, 270, 245, LIMB_WIDTH), // right arm, hanging forward
      `<rect x="150" y="195" width="90" height="90" rx="30" fill="${OUTLINE}" transform="rotate(28 200 235)" />`,
      `<rect x="154" y="199" width="82" height="82" rx="26" fill="${HEAD}" transform="rotate(28 200 235)" />`,
      head(155, 195, 30), // head dropped forward and down, signaling the hunch
    ].join('\n  '),
  ),
  // --- close/CTA slide: confident standing, thumbs up ---
  'thumbs-up': svg(
    [
      limb(185, 215, 180, 340, LIMB_WIDTH), // left leg
      limb(215, 215, 220, 340, LIMB_WIDTH), // right leg
      limb(172, 120, 140, 220, LIMB_WIDTH), // left arm, relaxed at side
      limb(228, 120, 255, 80, LIMB_WIDTH), // right arm, raised
      `<circle cx="255" cy="80" r="${LIMB_WIDTH / 2 + OUTLINE_WIDTH / 2}" fill="${OUTLINE}" />`,
      `<circle cx="255" cy="80" r="${LIMB_WIDTH / 2}" fill="${HEAD}" />`, // thumbs-up fist accent
      `<rect x="163" y="103" width="74" height="114" rx="26" fill="${OUTLINE}" />`,
      `<rect x="167" y="107" width="66" height="106" rx="22" fill="${HEAD}" />`,
      head(200, 70),
    ].join('\n  '),
  ),
};

mkdirSync(OUT_DIR, { recursive: true });

for (const [name, content] of Object.entries(poses)) {
  const filePath = join(OUT_DIR, `${name}.svg`);
  writeFileSync(filePath, content, 'utf-8');
  console.log(`wrote ${filePath}`);
}
