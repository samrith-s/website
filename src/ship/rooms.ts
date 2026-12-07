import projects from "@/projects.json";

import { averageFloorHeight, FLOORS, MAX_SCALE, ROCKET } from "./floors";

/** One line in a room's list. */
export type RoomItem = {
  name: string;
  detail: string;
  /** Small uppercase tag on the right. */
  tag: string;
  href?: string;
  /** Shown under the detail, e.g. Website · GitHub · X. */
  links?: readonly { label: string; href: string }[];
  /** Square icon, in place of the dot. */
  icon?: string;
  /** The first, glowing row. */
  live?: boolean;
};

export type Room = {
  title: string;
  intro: string;
  listLabel: string;
  /** Static items; the library fills its list from the essays instead. */
  items: readonly RoomItem[];
  /** Just names and details: no tags or arrows down the right. */
  plain?: boolean;
  /** Show a photo wall from src/assets/gallery/<gallery>/ instead of the list. */
  gallery?: string;
};

/**
 * The screen height the ship is framed for: the small viewport (100svh),
 * which stays put while a phone's toolbar slides in and out. Framing for
 * the live window height instead re-zoomed the whole ship on every step of
 * that slide. Self-contained, as the pages inline it.
 */
export const screenHeight = () => {
  let probe = document.getElementById("ship-svh");
  if (!probe) {
    probe = document.createElement("div");
    probe.id = "ship-svh";
    probe.setAttribute("aria-hidden", "true");
    probe.style.cssText =
      "position:fixed;top:0;left:0;width:0;height:100vh;height:100svh;visibility:hidden;pointer-events:none";
    (document.body ?? document.documentElement).append(probe);
  }
  return probe.offsetHeight || window.innerHeight;
};

/**
 * The fades are drawn at this height and sized with a transform (see
 * .ship-fade), so moving them never costs a layout or a repaint.
 */
export const FADE_HEIGHT = 1000;
/**
 * The transform that makes a fade `px` tall. Self-contained (1000 is
 * FADE_HEIGHT): the pages inline it into their first-paint scripts.
 */
export const fadeScale = (px: number) => `scaleY(${(px / 1000).toFixed(4)})`;

/** Keyed by floor id. */
export const ROOMS: Record<string, Room> = {
  greenhouse: {
    title: "Nature",
    intro:
      "Green things, growing slowly in the light. Photos I've taken over the years.",
    listLabel: "Photographs",
    gallery: "nature",
    items: [],
  },
  quarters: {
    title: "Elmo",
    intro: "Elmo runs this ship.",
    listLabel: "Photographs",
    gallery: "elmo",
    items: [],
  },
  workshop: {
    title: "Projects",
    intro:
      "Developer tools, to consumer apps. Most of them started as a painkiller for me.",
    listLabel: "On the bench",
    items: [
      {
        name: "Mitra",
        detail: "Grok bot, before Grok bot. Shut down",
        tag: "Shut down",
        icon: "/images/projects/mitra.webp",
        links: [
          { label: "Website", href: "https://mitra.run" },
          { label: "X", href: "https://x.com/withmitra" },
        ],
      },
      {
        name: "Hyperterse",
        detail: "A framework for building MCP servers.",
        tag: "MCP",
        icon: "/images/projects/hyperterse.webp",
        links: [
          { label: "Website", href: "https://hyperterse.com" },
          { label: "GitHub", href: "https://github.com/hyperterse/hyperterse" },
          { label: "X", href: "https://x.com/hyperterse" },
        ],
      },
      ...projects.map((p) => ({
        name: p.name,
        detail: p.description,
        tag: p.tag,
        icon: p.icon,
        links: [
          { label: "Website", href: p.site },
          { label: "GitHub", href: p.github },
        ],
      })),
    ],
    plain: true,
  },
  library: {
    title: "Essays",
    intro:
      "Long-form notes on how I think, the tools I use, and the craft of building software.",
    listLabel: "On the shelf",
    items: [],
  },
  comms: {
    title: "Connect",
    intro:
      "Pick a frequency. The radio is always on, wherever your corner of the internet is.",
    listLabel: "Channels",
    // Connect shows its channels as tiles, and the consulting form.
    items: [],
  },
  bridge: {
    title: "Experience",
    intro:
      "Fullstack developer and engineering leader. This is where the ship is pointed.",
    listLabel: "Flight log",
    // The bridge shows the experience timeline instead of a list.
    items: [],
  },
};

/** What the room close-up needs to know about a floor, in rocket pixels. */
export type Shot = {
  cx: number;
  cy: number;
  /** The floor's top and bottom edges, for the vignette. */
  top: number;
  bottom: number;
  floorH: number;
  focusW: number;
  maxScale: number;
};

/** The close-up of floor `i`: the lift's own framing of that floor. */
export function shotFor(i: number): Shot {
  const floor = FLOORS[i];
  return {
    cx: ROCKET.bodyCenterX,
    cy: (floor.top + floor.bottom) / 2,
    top: floor.top,
    bottom: floor.bottom,
    floorH: averageFloorHeight(FLOORS),
    focusW: ROCKET.focusWidth,
    maxScale: MAX_SCALE,
  };
}

/**
 * A room page's framing: exactly what the lift shows when parked at that
 * floor, zoomed in to 1.2x about the same point. With `zoom` 1, it is the
 * lift's own view of the floor (where the room page hands back to the lift).
 *
 * The one source of truth for the close-up: the lift's camera glides into
 * it and the room page draws it, both inlined before first paint, so the
 * function must stay self-contained (no imports, no closures).
 */
export function frameRoom(shot: Shot, vw: number, vh: number, zoom = 1.2) {
  const fit = Math.min(
    (vh * 0.5) / shot.floorH,
    (vw * 0.96) / shot.focusW,
    shot.maxScale
  );
  const scale = fit * zoom;
  const focusY = vw < 700 ? 0.5 : 0.52;
  const ty = Math.round(vh * focusY - shot.cy * scale);
  return {
    scale,
    tx: Math.round(vw / 2 - shot.cx * scale),
    ty,
    // The lift's vignette: floors above and below fade into space.
    fadeTop: Math.max(110, ty + shot.top * scale + 24),
    fadeBottom: Math.max(110, vh - (ty + shot.bottom * scale) + 24),
  };
}

/** Pixels per second (rocket space) when walking back to the lift. */
export const WALK_BACK_SPEED = 260;
