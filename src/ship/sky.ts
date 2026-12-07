/**
 * The starfield behind the ship: a slow, steady drift past the rocket. Distant
 * stars barely move, near ones a touch faster, so it reads as cruising through
 * space. Bright stars are little pixel crosses that twinkle.
 *
 * Every star comes from a fixed seed and its position from the wall clock, so
 * any page that draws the sky draws the same one at the same moment: moving
 * between the lift and a room never reshuffles the stars.
 *
 * Inlined into each page right after its canvas (it starts before the first
 * paint), so it must stay self-contained: no imports, no closures (which is
 * also why its helpers live inside it).
 */
/* oxlint-disable unicorn/consistent-function-scoping */
export function startSky(sky: HTMLCanvasElement) {
  const ctx = sky.getContext("2d");
  if (!ctx) {
    return;
  }
  const LAYERS = [
    { speed: 3, alpha: 0.35, share: 0.7 },
    { speed: 7, alpha: 0.6, share: 0.24 },
    { speed: 14, alpha: 1, share: 0.06 },
  ];
  const still = window.matchMedia("(prefers-reduced-motion: reduce)");
  /** A repeatable random number in [0, 1) for star `i`, channel `k`. */
  const rand = (i: number, k: number) => {
    const v = Math.sin(i * 127.1 + k * 311.7) * 43_758.5453;
    return v - Math.floor(v);
  };
  let vw = 0;
  let vh = 0;
  let dpr = 1;
  let count = 0;
  /*
   * Stars are laid out over the full screen height (100lvh) on every page,
   * whatever the canvas's own height, so the lift and a room page put every
   * star in the same place and the cut between them is invisible. The canvas
   * itself is sized to its box, so a phone's toolbar sliding never
   * reallocates it.
   */
  let boxW = 0;
  let boxH = 0;
  const fullHeight = () => {
    const probe = document.createElement("div");
    probe.style.cssText =
      "position:fixed;top:0;left:0;width:0;height:100vh;height:100lvh;visibility:hidden";
    document.documentElement.append(probe);
    const h = probe.offsetHeight;
    probe.remove();
    return h || window.innerHeight;
  };
  const size = () => {
    boxW = sky.clientWidth || window.innerWidth;
    boxH = sky.clientHeight || window.innerHeight;
    vw = boxW;
    vh = fullHeight();
    dpr = Math.min(2, window.devicePixelRatio || 1);
    sky.width = Math.round(boxW * dpr);
    sky.height = Math.round(boxH * dpr);
    count = Math.round((vw * vh) / 9000);
  };
  const draw = () => {
    const time = still.matches ? 0 : Date.now() / 1000;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, vw, vh);
    const span = vh + 8;
    for (let i = 0; i < count; i += 1) {
      const r = rand(i, 0);
      let layer = 2;
      if (r < LAYERS[0].share) {
        layer = 0;
      } else if (r < LAYERS[0].share + LAYERS[1].share) {
        layer = 1;
      }
      const { speed, alpha } = LAYERS[layer];
      const travel = rand(i, 2) * span + speed * time;
      // Each pass down the screen comes back in at a new column.
      const pass = Math.floor(travel / span);
      const x = Math.round(rand(i, 1 + pass * 7) * vw);
      const y = Math.round(travel - pass * span - 4);
      const phase = time + rand(i, 3) * 10;
      ctx.fillStyle = layer === 2 ? "#fff1d6" : "#dfe6ff";
      if (layer === 2) {
        // Pixel cross whose arms pulse in and out.
        ctx.globalAlpha = 1;
        ctx.fillRect(x, y, 2, 2);
        ctx.globalAlpha = Math.sin(phase * 1.7) > 0.2 ? 0.55 : 0.2;
        ctx.fillRect(x - 2, y, 2, 2);
        ctx.fillRect(x + 2, y, 2, 2);
        ctx.fillRect(x, y - 2, 2, 2);
        ctx.fillRect(x, y + 2, 2, 2);
      } else {
        const blink = Math.sin(phase * (0.8 + layer)) > 0.85 ? 0.35 : 1;
        ctx.globalAlpha = alpha * blink;
        const dot = layer === 1 ? 2 : 1;
        ctx.fillRect(x, y, dot, dot);
      }
    }
  };
  // About 24 redraws a second is plenty (the fastest stars move under a
  // pixel between them), and halves what a phone spends on the sky.
  let lastDraw = 0;
  const loop = (now: number) => {
    if (now - lastDraw >= 40) {
      lastDraw = now;
      draw();
    }
    requestAnimationFrame(loop);
  };
  size();
  draw();
  requestAnimationFrame(loop);
  window.addEventListener("resize", () => {
    if (
      (sky.clientWidth || window.innerWidth) === boxW &&
      (sky.clientHeight || window.innerHeight) === boxH
    ) {
      return;
    }
    size();
    draw();
  });
}
