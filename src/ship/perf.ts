/**
 * A frame-rate readout for checking the ship on a real phone: open any ship
 * page with ?perf (it sticks for the tab). Shows frames per second and the
 * worst frame of the last second, with switches that take one suspect out
 * at a time, to see what the frames are going on.
 */
const SWITCHES = [
  ["fx", "Room details"],
  ["sky", "Stars"],
  ["fade", "Fades"],
  ["art", "Pixel art"],
] as const;

export function mountPerf() {
  const params = new URLSearchParams(window.location.search);
  if (params.has("perf")) {
    sessionStorage.setItem("ship:perf", "1");
  }
  if (params.has("noperf")) {
    sessionStorage.removeItem("ship:perf");
  }
  if (sessionStorage.getItem("ship:perf") !== "1") {
    return;
  }
  const html = document.documentElement;
  const off = new Set<string>(
    JSON.parse(sessionStorage.getItem("ship:perf-off") ?? "[]")
  );
  const apply = () => {
    for (const [key] of SWITCHES) {
      html.classList.toggle(`perf-no-${key}`, off.has(key));
    }
    sessionStorage.setItem("ship:perf-off", JSON.stringify([...off]));
  };
  apply();

  const panel = document.createElement("div");
  panel.className = "perf-panel";
  const readout = document.createElement("p");
  panel.append(readout);
  for (const [key, label] of SWITCHES) {
    const button = document.createElement("button");
    button.type = "button";
    const paint = () => {
      button.textContent = `${off.has(key) ? "✕" : "✓"} ${label}`;
    };
    paint();
    button.addEventListener("click", () => {
      if (off.has(key)) {
        off.delete(key);
      } else {
        off.add(key);
      }
      apply();
      paint();
    });
    panel.append(button);
  }
  document.body.append(panel);

  let frames = 0;
  let worst = 0;
  let last = performance.now();
  let windowStart = last;
  const tick = (now: number) => {
    frames += 1;
    worst = Math.max(worst, now - last);
    last = now;
    if (now - windowStart >= 1000) {
      readout.textContent = `${Math.round((frames * 1000) / (now - windowStart))} fps · worst ${Math.round(worst)}ms`;
      frames = 0;
      worst = 0;
      windowStart = now;
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
