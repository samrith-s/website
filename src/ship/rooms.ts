import { NOW, SOCIALS } from "@/consts";
import projects from "@/projects.json";

import {
  averageFloorHeight,
  FLOORS,
  MAX_SCALE,
  ROCKET,
  SPRITES,
} from "./floors";

/** One line in a room's list. */
export type RoomItem = {
  name: string;
  detail: string;
  /** Small uppercase tag on the right. */
  tag: string;
  href?: string;
  /** The first, glowing row. */
  live?: boolean;
};

export type Room = {
  title: string;
  intro: string;
  listLabel: string;
  /** Static items; the library fills its list from the essays instead. */
  items: readonly RoomItem[];
};

/** Keyed by floor id. */
export const ROOMS: Record<string, Room> = {
  greenhouse: {
    title: "Nature",
    intro: "Green things, growing slowly in the light.",
    listLabel: "In the beds",
    items: [
      {
        name: "Tomatoes",
        detail: "Staked up and finally turning red.",
        tag: "Ripening",
        live: true,
      },
      {
        name: "Lettuce",
        detail: "The one that always grows back.",
        tag: "Leafy",
      },
      {
        name: "Sunflowers",
        detail: "Taller every time I look.",
        tag: "In bloom",
      },
    ],
  },
  quarters: {
    title: "Companions",
    intro: "Elmo runs this floor. Everyone else is just visiting.",
    listLabel: "On board",
    items: [
      {
        name: "Elmo",
        detail: "Golden retriever. Usually asleep on the bed.",
        tag: "Good boy",
        live: true,
      },
    ],
  },
  workshop: {
    title: "Projects",
    intro:
      "Small, sharp tools for developers. Most of them started as a fix for something that annoyed me.",
    listLabel: "On the bench",
    items: [
      {
        name: "Mitra",
        detail: "What I’m building right now.",
        tag: "On now",
        href: NOW.href,
        live: true,
      },
      {
        name: "Hyperterse",
        detail: "A framework for building MCP servers.",
        tag: "MCP",
      },
      ...projects.map((p) => ({
        name: p.name,
        detail: p.description,
        tag: p.tag,
        href: p.site,
      })),
    ],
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
    listLabel: "Open channels",
    items: SOCIALS.map((s, i) => ({
      name: s.label === "Twitter" ? "X" : s.label,
      detail: s.handle,
      tag: i === 0 ? "On air" : `Ch 0${i + 1}`,
      href: s.href,
      live: i === 0,
    })),
  },
  bridge: {
    title: "Experience",
    intro:
      "Fullstack developer and engineering leader. This is where the ship is pointed.",
    listLabel: "Flight log",
    items: [
      {
        name: "Building Mitra",
        detail: "Current heading. mitra.run",
        tag: "Now",
        href: NOW.href,
        live: true,
      },
      {
        name: "Creator of Hyperterse",
        detail: "An open framework for building MCP servers.",
        tag: "Open source",
      },
      {
        name: "Advising startups",
        detail: "Engineering advice and mentorship for early teams.",
        tag: "Ongoing",
      },
    ],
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
 * floor, zoomed in to 1.2x about the same point.
 *
 * The one source of truth for the close-up: the lift's camera glides into
 * it and the room page draws it, both inlined before first paint, so the
 * function must stay self-contained (no imports, no closures).
 */
export function frameRoom(shot: Shot, vw: number, vh: number) {
  const fit = Math.min(
    (vh * 0.5) / shot.floorH,
    (vw * 0.96) / shot.focusW,
    shot.maxScale
  );
  const scale = fit * 1.2;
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

/** The walk from the middle of a room back into the pod, in rocket pixels. */
export type WalkBack = {
  from: number;
  to: number;
  room: number;
  pod: number;
  speed: number;
};

export function walkBackFor(i: number): WalkBack {
  const floor = FLOORS[i];
  return {
    from: floor.standX,
    to: ROCKET.tubeX,
    // Feet on the room floor, a little behind its front edge; and inside the pod.
    room: floor.bottom - (floor.bottom - floor.top) * 0.03,
    pod: floor.dock - SPRITES.pod.floorInset,
    speed: WALK_BACK_SPEED,
  };
}

/**
 * Where the character is `seconds` into walking back to the lift: the room
 * page starts the walk the moment "Back to the lift" is clicked, and the lift
 * carries it on from the same clock. Self-contained, as it is inlined.
 */
export function walkBack(walk: WalkBack, seconds: number) {
  const duration = Math.max(0.25, Math.abs(walk.to - walk.from) / walk.speed);
  const t = Math.min(1, Math.max(0, seconds / duration));
  const up = Math.min(1, Math.max(0, (t - 0.75) / 0.25));
  const eased = up * up * (3 - 2 * up);
  return {
    t,
    duration,
    x: walk.from + (walk.to - walk.from) * t,
    feet: walk.room + (walk.pod - walk.room) * eased,
  };
}
