/**
 * Micro animations that bring the rooms to life, in rocket-image pixels.
 *
 * Plants, the dog and the cockpit lights are sprite sheets built from the art
 * itself (see `fx-sprites.json`); the effects here are drawn on top: lamp
 * glow, radar sweep, the workshop screen and meters.
 */

/** Which image a copied patch comes from. */
export type ArtSource = "rocket" | "quarters";

type Box = { x: number; y: number; w: number; h: number };

export type Glow = {
  kind: "glow";
  x: number;
  y: number;
  r: number;
  color: string;
  seconds: number;
};

export type Radar = {
  kind: "radar";
  cx: number;
  cy: number;
  r: number;
  /** Vertical squash, for screens drawn at an angle. */
  squash: number;
  color: string;
  seconds: number;
};

/** The painted lights inside this box flicker: only bright pixels brighten. */
export type Flicker = Box & {
  kind: "flicker";
  src: ArtSource;
  seconds: number;
  delay?: number;
};

export type Crt = Box & { kind: "crt" };

export type Bars = Box & { kind: "bars"; count: number; color: string };

export type Fx = Flicker | Glow | Radar | Crt | Bars;

/**
 * The dog's breathing: three frames cut from the Quarters redraw (3x dense),
 * where only the back and ribcage rise, in whole pixel blocks.
 */
export const DOG_BREATH = {
  src: "/images/ship/fx/dog-breathe.webp",
  x: 642,
  y: 1593,
  width: 102,
  height: 57,
  frames: 3,
  seconds: 4.2,
} as const;

export const FX: readonly Fx[] = [
  // ── Bridge ──
  {
    kind: "radar",
    cx: 767,
    cy: 250,
    r: 36,
    squash: 0.8,
    color: "120 255 150",
    seconds: 3.2,
  },
  { kind: "bars", x: 650, y: 262, w: 34, h: 22, count: 4, color: "#5dfc8d" },

  // ── Comms ──
  {
    kind: "flicker",
    src: "rocket",
    x: 592,
    y: 596,
    w: 104,
    h: 46,
    seconds: 2.7,
  },

  // ── Library ──
  { kind: "glow", x: 710, y: 945, r: 46, color: "255 214 130", seconds: 4 },

  // ── Workshop ──
  { kind: "crt", x: 833, y: 1244, w: 50, h: 40 },
  { kind: "glow", x: 578, y: 1270, r: 34, color: "255 214 130", seconds: 3.4 },

  // ── Quarters (from the high-resolution redraw) ──
  { kind: "glow", x: 466, y: 1620, r: 40, color: "255 200 110", seconds: 2.8 },

  // ── Greenhouse ──
];
