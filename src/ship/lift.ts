import {
  averageFloorHeight as floorHeight,
  FLAMES,
  FLOORS,
  MAX_SCALE,
  ROCKET,
  SPRITES,
  TUBE_FRONT,
} from "./floors";
import { fadeScale, frameRoom, ROOMS, screenHeight, shotFor } from "./rooms";

/**
 * The lift.
 *
 * Scroll position picks a floor; the pod rides the tube toward it and the
 * camera trails the pod. When the pod settles, the character walks out to the
 * middle of the room. If the visitor scrolls while the character is out, they
 * walk back into the pod before the lift moves again.
 *
 * Everything is positioned in rocket-image pixels inside `.ship-world`, which
 * is then scaled and translated as a whole, so sprites stay locked to the art
 * at any viewport size.
 */

type CharacterState = "inPod" | "exiting" | "out" | "boarding";

const LAST = FLOORS.length - 1;
/** Pixels per second, in rocket-image space. */
const WALK_OUT_SPEED = 150;
/** Back to the lift when the visitor scrolls away mid-room: a quick trot. */
const WALK_BACK_SPEED = 260;
/** Length of the opening fly-in from the whole rocket to the first floor. */
const INTRO_SECONDS = 1.8;
/** The opening ride: from the top of the page down to the starting floor. */
const ARRIVAL_SECONDS = 2.6;
/** Fade-in when the opening shot is skipped (see .ship[data-quick] in CSS). */
const QUICK_FADE_MS = 320;
/** The camera move between the lift view and a room page's close-up, either way. */
const ROOM_SHOT_SECONDS = 1.05;
/** Holds the visitor's own scrolling while the opening ride plays. */
const hold = (event: Event) => event.preventDefault();
const SCROLL_KEYS = new Set([
  "ArrowUp",
  "ArrowDown",
  "PageUp",
  "PageDown",
  "Home",
  "End",
  " ",
]);
const holdKeys = (event: KeyboardEvent) => {
  if (SCROLL_KEYS.has(event.key)) {
    event.preventDefault();
  }
};
/** Load and decode an image up front; a failed one just loads lazily later. */
async function decode(src: string) {
  const img = new Image();
  img.src = src;
  try {
    await img.decode();
  } catch {
    // Ignore: the page still works, the image just appears when it arrives.
  }
}

/**
 * Positions land on the screen's own pixels (a third of a CSS pixel on most
 * phones), not on whole CSS or art pixels: those are coarse enough on a
 * phone that steady motion comes out as uneven steps, which reads as jitter.
 */
const dpr = () => window.devicePixelRatio || 1;
const onScreenPixel = (v: number) => Math.round(v * dpr()) / dpr();
/** A rocket-image coordinate, snapped so it lands on a screen pixel at `scale`. */
const onPixel = (v: number, scale: number) =>
  Math.round(v * scale * dpr()) / (scale * dpr());
/** How long scrolling must be still before the lift counts as arrived. */
const SETTLE_MS = 160;
/**
 * How tightly the lift follows the page's scroll, and the camera the lift
 * (per second). The scroll is already smooth (momentum, snapping), so both
 * stay close behind it: slower rates read as the ship lagging the finger.
 */
const POD_FOLLOW = 26;
/** One floor's ride: slow and deliberate, like a real lift. */
const RIDE_SECONDS = 1.25;
/** Added for each further floor on a longer trip (up to five). */
const RIDE_EXTRA_SECONDS = 0.3;
const CAMERA_FOLLOW = 9;

const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Frame-rate independent smoothing factor. */
const ease = (rate: number, dt: number) => 1 - Math.exp(-rate * dt);
const smoothstep = (t: number) => t * t * (3 - 2 * t);

/** Interpolate a per-floor value at a fractional level. */
function along(level: number, pick: (i: number) => number) {
  const l = clamp(level, 0, LAST);
  const i = Math.floor(l);
  if (i >= LAST) {
    return pick(LAST);
  }
  return lerp(pick(i), pick(i + 1), l - i);
}

const floorCentre = (level: number) =>
  along(level, (i) => (FLOORS[i].top + FLOORS[i].bottom) / 2);
const averageFloorHeight = floorHeight(FLOORS);

/** Where feet rest when the character stands inside the pod. */
const dockLine = (level: number) => along(level, (i) => FLOORS[i].dock);
const podFeet = (level: number) => dockLine(level) - SPRITES.pod.floorInset;
/** Where feet rest on a room's floor, a little behind the front edge. */
const roomFeet = (i: number) =>
  FLOORS[i].bottom - (FLOORS[i].bottom - FLOORS[i].top) * 0.03;

/** The room page's note: which room, and when the walk back began. */
function readBackNote(): { id: string; at: number } | null {
  try {
    const note = JSON.parse(sessionStorage.getItem("ship:back") ?? "null");
    return note && typeof note.id === "string" && typeof note.at === "number"
      ? note
      : null;
  } catch {
    return null;
  }
}

export function mountLift(root: HTMLElement) {
  const worldEl = root.querySelector<HTMLElement>(".ship-world");
  const podEl = root.querySelector<HTMLElement>(".ship-pod");
  const meEl = root.querySelector<HTMLElement>(".ship-me");
  const glassEl = root.querySelector<HTMLElement>(".ship-pod-glass");
  const panelName = root.querySelector<HTMLElement>("[data-panel-name]");
  const cardEl = root.querySelector<HTMLElement>(".ship-card");
  const cardBlurb = root.querySelector<HTMLElement>("[data-card-blurb]");
  const cardLink = root.querySelector<HTMLAnchorElement>("[data-card-link]");
  const cardHint = root.querySelector<HTMLElement>("[data-card-hint]");
  const stops = [...root.querySelectorAll<HTMLElement>(".ship-stop")];
  const fadeTop = root.querySelector<HTMLElement>(".ship-fade-top");
  const fadeBottom = root.querySelector<HTMLElement>(".ship-fade-bottom");
  if (
    !worldEl ||
    !podEl ||
    !meEl ||
    !glassEl ||
    !cardEl ||
    stops.length !== FLOORS.length
  ) {
    return;
  }
  // Re-bound so the functions below see them as found.
  const world: HTMLElement = worldEl;
  const pod: HTMLElement = podEl;
  const me: HTMLElement = meEl;
  const glass: HTMLElement = glassEl;
  const card: HTMLElement = cardEl;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  // From here on this script draws every frame (see the inline script in ShipPage).
  root.dataset.mounted = "true";

  // ── Layout ────────────────────────────────────────────────────────────
  let vw = 0;
  let vh = 0;
  /** Zoom while visiting rooms, and the wider shot at the airlock. */
  let roomScale = 1;
  let airlockScale = 1;
  let focusY = 0.52;

  function measure() {
    vw = window.innerWidth;
    vh = screenHeight();
    // One floor fills about half the screen, but the rooms and the lift tube
    // never run off the sides on narrow screens, and the art is never blown
    // up past MAX_SCALE: bigger screens see more rocket, not bigger pixels.
    const fitWidth = (vw * 0.96) / ROCKET.focusWidth;
    roomScale = Math.min((vh * 0.5) / averageFloorHeight, fitWidth, MAX_SCALE);
    // The first screen pulls back far enough to show the thrusters burning.
    const airlockSpan = ROCKET.flamesBottom - FLOORS[0].top;
    airlockScale = Math.min(roomScale, (vh * 0.78) / airlockSpan);
    focusY = vw < 700 ? 0.5 : 0.52;
  }

  /** Zoom and the image row centred on screen, for a camera level. */
  function camera(level: number) {
    const t = smoothstep(clamp(level, 0, 1));
    const scale = lerp(airlockScale, roomScale, t);
    const airlockFocus = (FLOORS[0].top + ROCKET.flamesBottom) / 2 + 30;
    const focus = lerp(airlockFocus, floorCentre(level), t);
    // Opening shot: the whole rocket, flames included, while assets load.
    if (intro < 1) {
      const top = 150;
      const span = ROCKET.flamesBottom - top;
      const wide = Math.min((vh * 0.86) / span, (vw * 0.9) / ROCKET.width);
      const k = intro < 0.5 ? 4 * intro ** 3 : 1 - (-2 * intro + 2) ** 3 / 2;
      return {
        // Zoom in log space so the fly-in feels even, not a lurch at the end.
        scale: Math.exp(lerp(Math.log(wide), Math.log(scale), k)),
        focus: lerp(top + span / 2, focus, k),
        focusY: lerp(0.5, focusY, k),
      };
    }
    return { scale, focus, focusY };
  }

  // ── The ride ──────────────────────────────────────────────────────────
  // The lift keeps its own clock rather than following the page's scroll:
  // a phone scrolls on another thread and hands the page its position
  // unevenly, so anything tied to it judders. A swipe, a wheel flick or a
  // key moves one floor; the glide is worked out from time alone, so every
  // frame moves exactly as far as it should. Level 0 is the airlock.
  type Glide = {
    from: number;
    to: number;
    start: number;
    seconds: number;
    out: boolean;
  };
  let glide: Glide | null = null;
  /** Where the lift rests when it isn't gliding. */
  let rideAt = 0;

  /** The lift's level right now. */
  function rideLevel(now = performance.now()) {
    if (!glide) {
      return rideAt;
    }
    const t = clamp((now - glide.start) / (glide.seconds * 1000), 0, 1);
    // Ease in and out; a glide that took over from another eases out only,
    // so it carries on at speed instead of stopping first.
    const k = glide.out
      ? 1 - (1 - t) ** 3
      : t < 0.5
        ? 4 * t ** 3
        : 1 - (-2 * t + 2) ** 3 / 2;
    lastScrollAt = now;
    if (t >= 1) {
      rideAt = glide.to;
      glide = null;
      return rideAt;
    }
    return lerp(glide.from, glide.to, k);
  }

  /** Glide to a level; `seconds` defaults to a pace that suits the distance. */
  function rideTo(level: number, seconds?: number) {
    const now = performance.now();
    const from = rideLevel(now);
    const to = clamp(level, 0, LAST);
    if (Math.abs(to - from) < 0.001) {
      return;
    }
    if (reduceMotion.matches) {
      glide = null;
      rideAt = to;
      lastScrollAt = now;
      return;
    }
    const distance = Math.abs(to - from);
    glide = {
      from,
      to,
      start: now,
      seconds:
        seconds ??
        RIDE_SECONDS + RIDE_EXTRA_SECONDS * Math.min(distance - 1, 5),
      out: glide !== null,
    };
  }

  /** One floor up (+1) or down (-1) from wherever the lift is headed. */
  function step(dir: number) {
    const from = glide ? glide.to : Math.round(rideAt);
    rideTo(from + dir);
  }

  function goTo(level: number) {
    rideTo(level);
  }

  // ── State ─────────────────────────────────────────────────────────────
  let target = 0;
  let podLevel = 0;
  let camLevel = 0;
  let lastScrollAt = 0;
  /** 0 = whole rocket in view (loading), 1 = flown in to the floor. */
  let intro = 0;
  /** True once the ship is on screen at its floor and takes input. */
  let live = false;
  /** The opening ride is under way: the page scrolls itself and drives the lift. */
  let arriving = false;
  let loaded = false;
  let state: CharacterState = "inPod";
  /** Floor the character is on (or last stepped out on). */
  let roomIndex = 0;
  let meX: number = ROCKET.tubeX;
  let meFeet = podFeet(0);
  let walkFrom = 0;
  let walkTo = 0;
  let walkT = 0;
  let walkDuration = 0;
  let shownFloor = -1;
  let cardFloor = -1;
  /** Floor the lift is parked at, or null while it's moving. */
  let arrived: number | null = null;
  /** Room page to open once the character reaches the middle of the room. */
  let pendingHref: string | null = null;

  function startWalk(toX: number, speed: number) {
    walkFrom = meX;
    walkTo = toX;
    walkT = 0;
    walkDuration = Math.max(0.25, Math.abs(toX - meX) / speed);
  }

  // ── Room shot ─────────────────────────────────────────────────────────
  // Going into a room, the camera glides in until it frames the room exactly
  // as the room page does, so the page change is invisible. Coming back, the
  // lift opens on that same close-up and glides back out.
  let shotLevel: number | null = null;
  let shot = 0;
  let shotTarget = 0;
  let shotDone: (() => void) | null = null;
  let shotSeconds = ROOM_SHOT_SECONDS;
  /** The camera move into a room, under way while the character walks in. */
  let shotIn: Promise<void> | null = null;
  /**
   * The room shot runs as Web Animations on the camera and the fades, not as
   * a style per frame: phones then glide it on the GPU instead of redrawing
   * the whole ship at every step of the zoom. The frame loop follows its
   * clock, and only walks the character.
   */
  let shotAnims: Animation[] = [];
  let shotFrom = 0;
  let shotAnimTarget = -1;

  /** The room page's framing of a floor (see `frameRoom`). */
  function roomShot(level: number) {
    return ROOMS[FLOORS[level].id] ? frameRoom(shotFor(level), vw, vh) : null;
  }

  /** Run the room shot to `to` (1 = room close-up, 0 = lift); resolves when there. */
  function moveShot(level: number, to: number, seconds = ROOM_SHOT_SECONDS) {
    shotSeconds = seconds;
    shotLevel = level;
    shotTarget = to;
    root.dataset.shot = "true";
    return new Promise<void>((resolve) => {
      shotDone = resolve;
    });
  }

  /** The visitor asked to go into the room the lift is parked at. */
  function stepOut() {
    if (state !== "inPod" || arrived === null) {
      return false;
    }
    const floor = FLOORS[arrived];
    if (!floor.href) {
      return false;
    }
    pendingHref = floor.href;
    state = "exiting";
    startWalk(floor.standX, WALK_OUT_SPEED);
    // The camera moves in as they step out: one motion, not two.
    if (!reduceMotion.matches && roomShot(arrived)) {
      // Arriving together with the walk (walkDuration was set just above).
      shotIn = moveShot(arrived, 1, Math.max(ROOM_SHOT_SECONDS, walkDuration));
    }
    // The panel opens into the room page's "Ship / <room>".
    root.dataset.entering = "true";
    return true;
  }

  /** Reached the middle of the room: a beat, then the camera moves in. */
  function enterRoom() {
    const href = pendingHref;
    pendingHref = null;
    if (!href) {
      return;
    }
    // Arrived in the middle of the room: go once the camera has too.
    const zooming = shotIn;
    const go = async () => {
      await zooming;
      // Only if they're still standing there (no scroll in between).
      if (state === "out" && shotIn === zooming) {
        window.location.href = href;
      }
    };
    void go();
  }

  /** Let modified clicks (new tab, etc.) behave like normal links. */
  const isPlainClick = (event: MouseEvent) =>
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey;

  function setPanel(i: number) {
    if (i === shownFloor) {
      return;
    }
    shownFloor = i;
    if (panelName) {
      panelName.textContent = FLOORS[i].name;
    }
  }

  function setCard(i: number | null) {
    const next = i ?? -1;
    if (next === cardFloor) {
      return;
    }
    cardFloor = next;
    if (i === null) {
      card.dataset.visible = "false";
      return;
    }
    const floor = FLOORS[i];
    if (cardBlurb) {
      cardBlurb.textContent = floor.blurb;
    }
    if (cardLink) {
      cardLink.hidden = !floor.href;
      if (floor.href) {
        cardLink.href = floor.href;
        cardLink.setAttribute("aria-label", `Step inside: ${floor.name}`);
      }
    }
    if (cardHint) {
      cardHint.hidden = Boolean(floor.href);
    }
    card.dataset.visible = "true";
  }

  // ── Frame ─────────────────────────────────────────────────────────────
  let last = performance.now();
  let raf = 0;

  function frame(now: number) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const instant = reduceMotion.matches;

    // Until the ship has landed on screen, the lift holds at its floor and
    // ignores the scroll (which may still be settling).
    target = live || arriving ? rideLevel(now) : podLevel;
    const settledFloor = Math.round(target);
    const wantsToMove = Math.abs(target - roomIndex) > 0.02;
    const scrollIdle = now - lastScrollAt > SETTLE_MS;

    // Character first: the lift only moves with its passenger aboard.
    if ((state === "out" || state === "exiting") && wantsToMove) {
      pendingHref = null;
      if (shotLevel !== null && shotTarget === 1) {
        shotIn = null;
        void moveShot(shotLevel, 0);
      }
      delete root.dataset.entering;
      state = "boarding";
      startWalk(ROCKET.tubeX, WALK_BACK_SPEED);
    }

    if (state === "exiting" || state === "boarding") {
      walkT = instant ? 1 : walkT + dt / walkDuration;
      const t = clamp(walkT, 0, 1);
      meX = lerp(walkFrom, walkTo, t);
      // Step down out of the pod over the first quarter, up into it over the last.
      const room = roomFeet(roomIndex);
      const inPod = podFeet(roomIndex);
      meFeet =
        state === "exiting"
          ? lerp(inPod, room, smoothstep(clamp(t / 0.25, 0, 1)))
          : lerp(room, inPod, smoothstep(clamp((t - 0.75) / 0.25, 0, 1)));
      if (walkT >= 1) {
        state = state === "exiting" ? "out" : "inPod";
        if (state === "out") {
          enterRoom();
        }
      }
    }

    if (state === "inPod") {
      podLevel = instant
        ? target
        : lerp(podLevel, target, ease(POD_FOLLOW, dt));
      meX = ROCKET.tubeX;
      meFeet = podFeet(podLevel);

      // Scrolling only rides the lift; the passenger stays aboard until the
      // visitor asks to step inside.
      const settled =
        scrollIdle &&
        Math.abs(target - settledFloor) < 0.01 &&
        Math.abs(podLevel - settledFloor) < 0.006;
      if (settled && !arriving && settledFloor !== roomIndex) {
        // Keep the address bar on the floor the lift is parked at.
        const { path } = FLOORS[settledFloor];
        if (window.location.pathname + window.location.hash !== path) {
          history.replaceState(null, "", path);
        }
      }
      if (settled) {
        podLevel = settledFloor;
        roomIndex = settledFloor;
      }
      arrived = settled ? settledFloor : null;
    }

    // The camera trails the pod just enough to feel the ride, never enough to
    // lose it off screen.
    camLevel = instant
      ? podLevel
      : lerp(camLevel, podLevel, ease(CAMERA_FOLLOW, dt));
    camLevel = clamp(camLevel, podLevel - 0.35, podLevel + 0.35);

    // ── Render ──
    // Whole screen pixels for the camera, whole art pixels for the sprites,
    // so nothing ever sits between two pixels and smears.
    if (loaded && intro < 1) {
      intro = instant ? 1 : Math.min(1, intro + dt / INTRO_SECONDS);
      if (intro >= 1 && !arriving) {
        landed();
      }
    }
    const cam = camera(camLevel);
    const base = {
      scale: cam.scale,
      tx: vw / 2 - ROCKET.bodyCenterX * cam.scale,
      ty: vh * cam.focusY - cam.focus * cam.scale,
    };
    let view = base;

    // Blend toward a room page's close-up (see "Room shot").
    if (shotLevel !== null) {
      const close = roomShot(shotLevel);
      if (close && !instant && shotAnimTarget !== shotTarget) {
        startShotAnimation(base, close);
      }
      const running = shotAnims[0];
      if (running && shotAnimTarget === shotTarget) {
        const duration = Number(running.effect?.getTiming().duration) || 1;
        const t = clamp(Number(running.currentTime ?? 0) / duration, 0, 1);
        shot = lerp(shotFrom, shotTarget, t);
      } else {
        const step = instant ? 1 : dt / shotSeconds;
        shot =
          shotTarget > shot
            ? Math.min(shotTarget, shot + step)
            : Math.max(shotTarget, shot - step);
      }
      if (close) {
        view = shotView(base, close, shot);
      }
      if (shot === shotTarget) {
        if (shot === 0) {
          shotLevel = null;
          delete root.dataset.shot;
        }
        // Hand the final frame back to plain styles, then drop the animations.
        writeCamera(view, camLevel, true);
        stopShotAnimation();
        shotDone?.();
        shotDone = null;
      }
    }
    if (shotAnims.length === 0) {
      writeCamera(view, camLevel);
    }

    const podY = onPixel(dockLine(podLevel) - SPRITES.pod.height, view.scale);
    const podTransform = `translate3d(${onPixel(ROCKET.tubeX - SPRITES.pod.width / 2, view.scale)}px, ${podY}px, 0)`;
    put(pod, "transform", podTransform);
    put(glass, "transform", podTransform);

    const walking = state === "exiting" || state === "boarding";
    const sprite = SPRITES.walk; // the container is sized to the walk frame
    setData(me, "pose", walking ? "walk" : "idle");
    setData(me, "out", state === "inPod" ? "false" : "true");
    // The walk sheet faces left; mirror it when heading back to the lift.
    const flip = walking && walkTo > walkFrom ? -1 : 1;
    put(
      me,
      "transform",
      `translate3d(${onPixel(meX - sprite.width / 2, view.scale)}px, ${onPixel(meFeet - sprite.height, view.scale)}px, 0) scaleX(${flip})`
    );
    // Glass sits over the character only while they are inside the pod.
    put(glass, "opacity", state === "inPod" ? "1" : "0");

    setPanel(Math.round(podLevel));
    setCard(state === "inPod" && live ? arrived : null);

    // While anything moves, the little animations in the rooms hold still:
    // each of their steps would otherwise redraw part of the moving ship.
    const moving =
      shotLevel !== null ||
      walking ||
      intro < 1 ||
      arriving ||
      Math.abs(target - podLevel) > 0.002 ||
      Math.abs(podLevel - camLevel) > 0.002;
    setData(root, "moving", moving ? "true" : null);

    raf = requestAnimationFrame(frame);
  }

  // ── Drawing ───────────────────────────────────────────────────────────
  // Every style is written only when it changes, so a still ship costs
  // nothing per frame, and the fades move by transform alone.
  const written = new WeakMap<HTMLElement, Map<string, string>>();
  function put(el: HTMLElement, prop: "transform" | "opacity", value: string) {
    let seen = written.get(el);
    if (!seen) {
      seen = new Map();
      written.set(el, seen);
    }
    if (seen.get(prop) !== value) {
      seen.set(prop, value);
      el.style[prop] = value;
    }
  }
  function setData(el: HTMLElement, key: string, value: string | null) {
    if ((el.dataset[key] ?? null) !== value) {
      if (value === null) {
        delete el.dataset[key];
      } else {
        el.dataset[key] = value;
      }
    }
  }

  type View = { scale: number; tx: number; ty: number };

  /** The camera part way (`k` of the way, eased) from the lift to a room's close-up. */
  function shotView(from: View, close: View, amount: number): View {
    // Ease in and out, zooming in log space so the speed feels even.
    const k = amount ** 3 * (amount * (amount * 6 - 15) + 10);
    const scale = Math.exp(
      lerp(Math.log(from.scale), Math.log(close.scale), k)
    );
    // Zoom about the camera's own focus point, so it reads as one push in.
    const px = vw / 2;
    const py = vh * focusY;
    const cx = lerp(
      (px - from.tx) / from.scale,
      (px - close.tx) / close.scale,
      k
    );
    const cy = lerp(
      (py - from.ty) / from.scale,
      (py - close.ty) / close.scale,
      k
    );
    return { scale, tx: px - cx * scale, ty: py - cy * scale };
  }

  /** The camera, and the fades framed around the floor in view. */
  function cameraStyles(view: View, level: number) {
    const roomTop = view.ty + along(level, (i) => FLOORS[i].top) * view.scale;
    const roomBottom =
      view.ty + along(level, (i) => FLOORS[i].bottom) * view.scale;
    return {
      world: `translate3d(${onScreenPixel(view.tx)}px, ${onScreenPixel(view.ty)}px, 0) scale(${view.scale})`,
      top: fadeScale(Math.max(110, roomTop + 24)),
      bottom: fadeScale(Math.max(110, vh - roomBottom + 24)),
    };
  }

  function writeCamera(view: View, level: number, force = false) {
    const styles = cameraStyles(view, level);
    if (force) {
      written.get(world)?.delete("transform");
      if (fadeTop) {
        written.get(fadeTop)?.delete("transform");
      }
      if (fadeBottom) {
        written.get(fadeBottom)?.delete("transform");
      }
    }
    put(world, "transform", styles.world);
    // Floors above and below fade into space. The bottom fade only exists
    // once the lift has left the airlock, so the thrusters stay sharp on the
    // first screen.
    if (fadeTop) {
      put(fadeTop, "transform", styles.top);
      put(fadeTop, "opacity", intro.toFixed(3));
    }
    if (fadeBottom) {
      put(fadeBottom, "transform", styles.bottom);
      put(fadeBottom, "opacity", (clamp(camLevel, 0, 1) * intro).toFixed(3));
    }
  }

  function startShotAnimation(from: View, close: View) {
    stopShotAnimation(true);
    shotFrom = shot;
    shotAnimTarget = shotTarget;
    const duration = Math.abs(shotTarget - shot) * shotSeconds * 1000;
    if (duration < 1) {
      return;
    }
    const SAMPLES = 32;
    const frames = Array.from({ length: SAMPLES + 1 }, (_, j) =>
      cameraStyles(
        shotView(from, close, lerp(shotFrom, shotTarget, j / SAMPLES)),
        camLevel
      )
    );
    const options: KeyframeAnimationOptions = {
      duration,
      easing: "linear",
      fill: "forwards",
    };
    shotAnims = [
      world.animate(
        frames.map((f) => ({ transform: f.world })),
        options
      ),
    ];
    if (fadeTop) {
      shotAnims.push(
        fadeTop.animate(
          frames.map((f) => ({ transform: f.top })),
          options
        )
      );
    }
    if (fadeBottom) {
      shotAnims.push(
        fadeBottom.animate(
          frames.map((f) => ({ transform: f.bottom })),
          options
        )
      );
    }
  }

  /** Drop the shot's animations; `keep` first pins where they had got to. */
  function stopShotAnimation(keep = false) {
    if (keep && shotAnims.length > 0 && shotLevel !== null) {
      const close = roomShot(shotLevel);
      const cam = camera(camLevel);
      if (close) {
        writeCamera(
          shotView(
            {
              scale: cam.scale,
              tx: vw / 2 - ROCKET.bodyCenterX * cam.scale,
              ty: vh * cam.focusY - cam.focus * cam.scale,
            },
            close,
            shot
          ),
          camLevel,
          true
        );
      }
    }
    for (const animation of shotAnims) {
      animation.cancel();
    }
    shotAnims = [];
    shotAnimTarget = -1;
  }

  // ── Wiring ────────────────────────────────────────────────────────────
  measure();
  // Only a real change of size: a phone's toolbar sliding in and out
  // resizes the window but not the screen the ship is framed for.
  let measured = `${window.innerWidth}x${screenHeight()}`;
  window.addEventListener("resize", () => {
    const size = `${window.innerWidth}x${screenHeight()}`;
    if (size !== measured) {
      measured = size;
      measure();
    }
  });
  // Gestures ride the lift, one floor each. Up the page is up the rocket.
  const canRide = () => live && !arriving && pendingHref === null;
  // Wheels and trackpads: a burst of events (a trackpad's glide included)
  // is one gesture, ended by a short pause.
  let lastWheel = 0;
  let burstStepped = false;
  window.addEventListener(
    "wheel",
    (event) => {
      if (event.ctrlKey) {
        return;
      }
      event.preventDefault();
      const now = performance.now();
      if (now - lastWheel > 200) {
        burstStepped = false;
      }
      lastWheel = now;
      const delta =
        Math.abs(event.deltaY) >= Math.abs(event.deltaX) ? event.deltaY : 0;
      if (!burstStepped && Math.abs(delta) > 3 && canRide()) {
        burstStepped = true;
        step(delta > 0 ? -1 : 1);
      }
    },
    { passive: false }
  );
  // Touch: the page holds still under the finger; the swipe rides on release.
  let touchY: number | null = null;
  window.addEventListener(
    "touchstart",
    (event) => {
      touchY = event.touches.length === 1 ? event.touches[0].clientY : null;
    },
    { passive: true }
  );
  window.addEventListener(
    "touchmove",
    (event) => {
      if (event.cancelable) {
        event.preventDefault();
      }
    },
    { passive: false }
  );
  window.addEventListener("touchend", (event) => {
    if (touchY === null) {
      return;
    }
    const dy = touchY - event.changedTouches[0].clientY;
    touchY = null;
    if (Math.abs(dy) > 24 && canRide()) {
      step(dy > 0 ? -1 : 1);
    }
  });
  window.addEventListener("keydown", (event) => {
    const el = event.target as HTMLElement | null;
    if (
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      el?.closest("input, textarea, select, [contenteditable]")
    ) {
      return;
    }
    const moves: Record<string, number> = {
      ArrowDown: -1,
      PageDown: -1,
      ArrowUp: 1,
      PageUp: 1,
      " ": event.shiftKey ? 1 : -1,
    };
    if (event.key in moves || event.key === "Home" || event.key === "End") {
      event.preventDefault();
      if (!canRide()) {
        return;
      }
      if (event.key === "Home") {
        rideTo(LAST);
      } else if (event.key === "End") {
        rideTo(0);
      } else {
        step(moves[event.key]);
      }
    }
  });

  cardLink?.addEventListener("click", (event) => {
    if (!isPlainClick(event)) {
      return;
    }
    if (stepOut()) {
      event.preventDefault();
    }
  });

  for (const button of root.querySelectorAll<HTMLElement>("[data-floor]")) {
    button.addEventListener("click", (event) => {
      if (!isPlainClick(event)) {
        return;
      }
      event.preventDefault();
      const i = Number(button.dataset.floor);
      // Clicking the room the lift is parked at steps inside; any other room
      // calls the lift there.
      if (i === arrived) {
        stepOut();
      } else {
        goTo(i);
      }
    });
  }

  // Coming back via the browser's back button restores this page as it was
  // left, with the character standing in the room: send them back aboard.
  window.addEventListener("hashchange", () => {
    const level = FLOORS.findIndex(
      (f) => f.path === `/${window.location.hash}`
    );
    if (level !== -1) {
      rideTo(level);
    }
  });
  window.addEventListener("pageshow", (event) => {
    if (!event.persisted) {
      return;
    }
    delete root.dataset.shot;
    delete root.dataset.entering;
    stopShotAnimation();
    shotLevel = null;
    shot = 0;
    if (state === "inPod") {
      return;
    }
    state = "boarding";
    startWalk(ROCKET.tubeX, WALK_BACK_SPEED);
  });

  // Start at the floor the anchor names ("/#essays"); no anchor is the airlock.
  history.scrollRestoration = "manual";
  const startAt = Math.max(
    0,
    FLOORS.findIndex((f) => f.path === `/${window.location.hash}`)
  );
  rideAt = startAt;
  podLevel = startAt;
  camLevel = startAt;
  target = startAt;
  roomIndex = startAt;
  meFeet = podFeet(startAt);
  // Back from a room page: it has already walked the character into the pod
  // and pulled the camera out to this floor's view, and the inline script in
  // ShipPage drew that exact frame. Nothing moves; the lift UI fades back in.
  const note = readBackNote();
  sessionStorage.removeItem("ship:back");
  let returning =
    note?.id === FLOORS[startAt].id && Boolean(FLOORS[startAt].href);

  // Give the first scroll a beat to land before the character steps out.
  lastScrollAt = performance.now() + 450;

  // Show the rocket as soon as it's decoded, zoomed out; fly in once every
  // sprite is decoded too, so nothing pops in or stutters on first use.
  const rest = [
    TUBE_FRONT.src,
    FLAMES.src,
    SPRITES.pod.src,
    SPRITES.idle.src,
    SPRITES.walk.src,
    ...FLOORS.flatMap((f) => (f.art ? [f.art.src] : [])),
  ];
  // Coming back from a room, or every image already sits in the memory
  // cache: skip the opening shot entirely and frame the floor from the very
  // first paint, instead of flashing the wide view and snapping in.
  const cached = [ROCKET.src, ...rest].every((src) => {
    const img = new Image();
    img.src = src;
    return img.complete && img.naturalWidth > 0;
  });
  const quickStart = returning || cached;
  if (quickStart) {
    intro = 1;
    root.dataset.quick = "true";
  }
  // A fresh visit rides in: the page starts at the very top and scrolls itself
  // down to the starting floor, so the rocket rises into place from below.
  // The visitor's own scrolling waits until it has arrived.
  const rideIn = !quickStart && !reduceMotion.matches && startAt < LAST;
  if (rideIn) {
    arriving = true;
    rideAt = LAST;
    podLevel = LAST;
    camLevel = LAST;
    target = LAST;
    meFeet = podFeet(LAST);
    window.addEventListener("wheel", hold, { passive: false });
    window.addEventListener("touchmove", hold, { passive: false });
    window.addEventListener("keydown", holdKeys);
  }

  const sprites = Promise.all(rest.map(decode));
  const showRocket = async () => {
    await decode(ROCKET.src);
    // A quick start waits and reveals everything at once, already framed.
    if (!quickStart) {
      root.dataset.ready = "true";
    }
  };
  /** The camera is at the floor: the ship is live. */
  function landed() {
    live = true;
    lastScrollAt = performance.now();
    root.dataset.intro = "done";
    if (returning) {
      returning = false;
      // The floor panel and card fade back in.
      delete root.dataset.shot;
    }
  }

  /** Ride down from the top of the rocket to the starting floor, then hand over. */
  const arrive = async () => {
    rideTo(startAt, ARRIVAL_SECONDS);
    await new Promise<void>((resolve) => {
      const wait = () => {
        if (glide) {
          requestAnimationFrame(wait);
        } else {
          resolve();
        }
      };
      requestAnimationFrame(wait);
    });
    window.removeEventListener("wheel", hold);
    window.removeEventListener("touchmove", hold);
    window.removeEventListener("keydown", holdKeys);
    arriving = false;
    if (intro >= 1) {
      landed();
    }
  };

  const flyIn = async () => {
    await Promise.all([showRocket(), sprites, document.fonts?.ready]);
    lastScrollAt = performance.now();
    loaded = true;
    root.dataset.loaded = "true";
    if (rideIn) {
      await arrive();
      return;
    }
    if (quickStart) {
      root.dataset.ready = "true";
      if (!returning) {
        await new Promise((resolve) => {
          window.setTimeout(resolve, reduceMotion.matches ? 0 : QUICK_FADE_MS);
        });
      }
      landed();
    }
  };
  void flyIn();
  raf = requestAnimationFrame(frame);

  return () => cancelAnimationFrame(raf);
}
