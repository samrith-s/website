import sprites from "./sprites.json";

/** Size of one art pixel, in rocket-image pixels. */
export const ART_PIXEL = sprites.artPixel;

/**
 * Geometry of the rocket artwork, in source-image pixels.
 *
 * Everything the lift needs (where each floor sits, where the tube runs,
 * where the thrusters burn) is measured once against `rocket.webp` and lives
 * here, so swapping the artwork means re-measuring this file only.
 */

export const ROCKET = {
  src: "/images/ship/rocket.webp",
  width: sprites.rocket[0] * sprites.artPixel,
  height: sprites.rocket[1] * sprites.artPixel,
  /** Horizontal centre of the rocket body; the camera keeps this centred. */
  bodyCenterX: 762,
  /** Width the camera must keep on screen on narrow viewports (rooms + tube). */
  focusWidth: 700,
  /** Centre line of the glass lift tube. */
  tubeX: 1016,
  /** Lowest point of the engine flames; the first screen keeps it in view. */
  flamesBottom: 2720,
} as const;

/**
 * The tube's collars and glass edges, cut from the rocket art and drawn in
 * front of the pod, so the pod reads as riding inside the tube.
 */
export const TUBE_FRONT = {
  src: "/images/ship/tube-front.webp",
  x: sprites.tubeFront[0],
  y: sprites.tubeFront[1],
  width: sprites.tubeFront[2],
  height: sprites.tubeFront[3],
} as const;

/** Animated pixel flames under each nozzle (a strip of frames). */
const { flame } = sprites;
export const FLAMES = {
  src: "/images/ship/flame.webp",
  frames: flame.frames,
  width: flame.frame[0] * flame.pixel,
  height: flame.frame[1] * flame.pixel,
  top: flame.top,
  xs: flame.x,
} as const;

/** The lift camera never blows the art up past this (bigger screens see more rocket). */
export const MAX_SCALE = 1.5;

/** Average room height; the lift frames one floor at about half the screen. */
export const averageFloorHeight = (
  floors: readonly { top: number; bottom: number }[]
) => floors.reduce((sum, f) => sum + (f.bottom - f.top), 0) / floors.length;

export type Floor = {
  /** Used for the stop's DOM id. */
  id: string;
  /** The floor's place on the lift ("/#essays"): opening it starts the lift there. */
  path: string;
  /** What the lift panel shows. */
  level: string;
  name: string;
  blurb: string;
  /** Room page behind "Step inside"; the airlock is just the welcome mat. */
  href?: string;
  /** Interior of the room: ceiling line and floor line, in image pixels. */
  top: number;
  bottom: number;
  /** Where the character stands when they step out (room centre). */
  standX: number;
  /** Pod base line: 14px below the top of this floor's collar lip, so the base seats into the ring. */
  dock: number;
  /**
   * High-resolution redraw of the room, laid over the rocket art at this
   * box (rocket pixels). The image itself is 3x denser than the hull.
   */
  art?: { src: string; x: number; y: number; width: number; height: number };
};

/** Bottom to top: the visitor boards at the airlock and rides up. */
export const FLOORS: readonly Floor[] = [
  {
    id: "airlock",
    path: "/",
    level: "G",
    name: "Airlock",
    blurb: "Welcome aboard",
    top: 2088,
    bottom: 2366,
    standX: 690,
    dock: 2341,
  },
  {
    id: "greenhouse",
    path: "/#nature",
    level: "1",
    name: "Greenhouse",
    blurb: "Nature, growing slowly",
    href: "/nature/",
    top: 1796,
    bottom: 2063,
    standX: 690,
    dock: 2067,
  },
  {
    id: "quarters",
    path: "/#companions",
    level: "2",
    name: "Quarters",
    blurb: "Elmo and the companions",
    href: "/companions/",
    art: {
      src: "/images/ship/room-quarters.webp",
      x: 430,
      y: 1470,
      width: 520,
      height: 312,
    },
    top: 1478,
    bottom: 1774,
    standX: 700,
    dock: 1778,
  },
  {
    id: "workshop",
    path: "/#projects",
    level: "3",
    name: "Workshop",
    blurb: "Things I’m building",
    href: "/projects/",
    top: 1144,
    bottom: 1458,
    standX: 700,
    dock: 1461,
  },
  {
    id: "library",
    path: "/#essays",
    level: "4",
    name: "Library",
    blurb: "Writing & wandering thoughts",
    href: "/essays/",
    top: 793,
    bottom: 1121,
    standX: 690,
    dock: 1130,
  },
  {
    id: "comms",
    path: "/#connect",
    level: "5",
    name: "Comms",
    blurb: "Say hello from your corner",
    href: "/connect/",
    top: 479,
    bottom: 767,
    standX: 700,
    dock: 770,
  },
  {
    id: "bridge",
    path: "/#experience",
    level: "6",
    name: "Bridge",
    blurb: "What I’m up to now",
    href: "/experience/",
    top: 206,
    bottom: 452,
    standX: 720,
    dock: 484,
  },
];

/**
 * Sprite files and their on-ship sizes, in rocket-image pixels.
 *
 * All art is exported as true pixel art at 1/ART_PIXEL scale (sizes in
 * `sprites.json`) and drawn back up with nearest-neighbour, so one art pixel
 * is the same size everywhere: rocket, pod and character all read as one game.
 */
const art = (n: number) => n * ART_PIXEL;

export const SPRITES = {
  pod: {
    src: "/images/ship/pod.webp",
    width: art(sprites.pod[0]),
    height: art(sprites.pod[1]),
    /** Height of the bottom cap; the character's feet rest on top of it. */
    floorInset: art(Math.round(sprites.pod[1] * 0.13)),
  },
  idle: {
    src: "/images/ship/me-idle.webp",
    width: art(sprites.idle[0]),
    height: art(sprites.idle[1]),
  },
  walk: {
    src: "/images/ship/me-walk.webp",
    frames: 4,
    width: art(sprites.walkFrame[0]),
    height: art(sprites.walkFrame[1]),
  },
} as const;
