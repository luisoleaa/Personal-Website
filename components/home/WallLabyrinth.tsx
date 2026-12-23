"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { CSSProperties, PointerEvent } from "react";
import { createPortal } from "react-dom";
import { buildLabyrinth } from "@/lib/ascii";
import stone from "@/public/crossing/right.webp";
import hudStyles from "./Hud.module.css";
import styles from "./WallLabyrinth.module.css";

/* An eleven-ring labyrinth cut into the wall past the pillar, like the finger
   labyrinth at Lucca. The path comes from the same builder as before; here its
   square rings are bent into circles. Reaching the center opens it: the disc
   parts down the middle like a pair of doors, on a verse cut into the stone. */

const PACE_MS = 28;

const { path, M } = buildLabyrinth();
path.push([M, M]); // finish in the middle of the center chamber
const LAST = path.length - 1;

const points = path.map(([x, y]) => {
  const dx = x - M;
  const dy = y - M;
  const d = Math.max(Math.abs(dx), Math.abs(dy));
  if (d === 0) return [0, 0] as const;
  const q = Math.PI / 4;
  const angle =
    Math.abs(dy) >= Math.abs(dx)
      ? dy > 0
        ? 2 * q - (dx / d) * q
        : -2 * q + (dx / d) * q
      : dx > 0
        ? (dy / d) * q
        : 4 * q - (dy / d) * q;
  // Rounded so the server and the browser write the same markup.
  return [
    Math.round(d * Math.cos(angle) * 100) / 100,
    Math.round(d * Math.sin(angle) * 100) / 100,
  ] as const;
});
const line = "M" + points.map((p) => p.join(" ")).join("L");
const lengths = points.reduce<number[]>((all, p, i) => {
  const q = points[i - 1];
  all.push(q ? all[i - 1] + Math.hypot(p[0] - q[0], p[1] - q[1]) : 0);
  return all;
}, []);

export function LabyrinthMark() {
  return (
    <svg viewBox="-27 -27 54 54" aria-hidden="true">
      <circle r="26" className={styles.rim} />
      <path d={line} className={styles.groove} />
      <circle r="2.2" className={styles.chamber} />
    </svg>
  );
}

const VERSE =
  "Blessed is the one who perseveres under trial because, having stood the test, that person will receive the crown of life that the Lord has promised to those who love him.";

const KEYS: Record<string, [number, number]> = {
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
};

const PAD = [
  ["up", "↑", 0, -1],
  ["left", "←", -1, 0],
  ["down", "↓", 0, 1],
  ["right", "→", 1, 0],
] as const;

export default function WallLabyrinth({
  near,
  reachable,
  hud,
  onEnter,
  onLeave,
}: {
  near: boolean;
  reachable: boolean;
  hud: HTMLElement | null;
  onEnter: () => void;
  onLeave: () => void;
}) {
  const [at, setAt] = useState(0);
  const [steps, setSteps] = useState(0);
  const [walking, setWalking] = useState(false);
  const hold = useRef<ReturnType<typeof setInterval>>(undefined);
  const pull = useRef(0);
  const walk = useRef<HTMLButtonElement>(null);
  const position = useRef(0);
  const done = at >= LAST;

  const release = useCallback(() => {
    clearInterval(hold.current);
    cancelAnimationFrame(pull.current);
    pull.current = 0;
  }, []);

  const go = useCallback(
    (to: number) => {
      const next = Math.max(0, Math.min(LAST, to));
      const moved = Math.abs(next - position.current);
      if (!moved) return;
      position.current = next;
      setSteps((n) => n + moved);
      setAt(next);
      if (next === LAST) release();
    },
    [release],
  );

  /* Steers toward dx, dy for as long as it is held. It sets off whichever way
     the path runs closest to that direction, then follows the path around its
     curves until it turns back against the direction. */
  const steer = useCallback(
    (dx: number, dy: number) => {
      release();
      setWalking(false);
      // At the center the doors are open; only starting over closes them.
      if (position.current === LAST) return;
      const toward = (way: number) => {
        const from = points[position.current];
        const to = points[position.current + way];
        if (!to) return -1;
        const vx = to[0] - from[0];
        const vy = to[1] - from[1];
        return (vx * dx + vy * dy) / (Math.hypot(vx, vy) || 1);
      };
      const way = toward(1) >= toward(-1) ? 1 : -1;
      if (toward(way) < 0.3) return;
      go(position.current + way);
      hold.current = setInterval(() => {
        if (toward(way) < -0.25) release();
        else go(position.current + way);
      }, PACE_MS);
    },
    [go, release],
  );

  /* Pulls the light along the path after the pointer. It only ever slides to a
     neighboring point, so it cannot jump a wall. */
  const pointer = useRef<[number, number]>([0, 0]);
  const drawn = useRef<HTMLButtonElement>(null);
  const locate = (e: PointerEvent) => {
    // Measured on the drawing itself: the area that can be pressed is wider.
    const box = drawn.current?.getBoundingClientRect();
    if (!box) return;
    pointer.current = [
      ((e.clientX - box.left) / box.width) * 54 - 27,
      ((e.clientY - box.top) / box.height) * 54 - 27,
    ];
  };
  const drag = (e: PointerEvent) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    release();
    setWalking(false);
    locate(e);
    const off = (i: number) =>
      points[i]
        ? Math.hypot(
            points[i][0] - pointer.current[0],
            points[i][1] - pointer.current[1],
          )
        : Infinity;
    pull.current = requestAnimationFrame(function tick() {
      let i = position.current;
      for (let n = 0; n < 5; n++) {
        // Looks a few points ahead, to get around the tight turns.
        const near = [1, -1, 2, -2, 3, -3, 4, -4].find(
          (d) => off(i + d) < off(i) - 0.05,
        );
        if (!near) break;
        i += Math.sign(near);
        if (Math.abs(near) > 1) i += near - Math.sign(near);
      }
      pull.current = requestAnimationFrame(tick);
      go(i);
    });
  };

  useEffect(() => {
    if (!near) return;
    walk.current?.focus({ preventScroll: true });
    let held = "";
    const onDown = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const way = KEYS[e.key];
      if (!way) return;
      e.preventDefault();
      if (e.repeat) return;
      held = e.key;
      steer(...way);
    };
    const onUp = (e: KeyboardEvent) => {
      if (e.key === held) release();
    };
    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);
    window.addEventListener("blur", release);
    return () => {
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
      window.removeEventListener("blur", release);
      release();
    };
  }, [near, steer, release]);

  useEffect(() => {
    if (!walking || !near || done) return;
    let last = performance.now();
    let owed = 0;
    let frame = requestAnimationFrame(function tick(now) {
      owed += Math.min(0.1, (now - last) / 1000) * 38;
      last = now;
      const whole = Math.floor(owed);
      if (whole) {
        owed -= whole;
        go(position.current + whole);
      }
      frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [walking, near, done, go]);

  const press = (dx: number, dy: number) => (e: PointerEvent) => {
    e.preventDefault();
    steer(dx, dy);
  };

  const reset = () => {
    release();
    position.current = 0;
    setAt(0);
    setSteps(0);
    setWalking(false);
  };

  const status = done
    ? `You reached the center in ${steps} steps.`
    : steps === 0
      ? "You are at the entrance."
      : `${Math.round((100 * at) / LAST)}% of the way in, ${steps} steps so far.`;

  const drawing = (
    <svg viewBox="-27 -27 54 54" aria-hidden="true">
      <circle r="26" className={styles.rim} />
      <g transform="translate(0.16 0.3)">
        <path d={line} className={styles.lip} />
      </g>
      <path d={line} className={styles.groove} />
      <circle r="2.2" className={styles.chamber} />
      <path
        d={line}
        className={styles.trail}
        strokeDasharray={`${lengths[at]} 9999`}
      />
      {(near || at > 0) && (
        <circle
          cx={points[at][0]}
          cy={points[at][1]}
          r="0.85"
          className={styles.walker}
        />
      )}
    </svg>
  );

  return (
    <>
      <button
        ref={drawn}
        type="button"
        className={styles.carving}
        aria-label="The labyrinth"
        aria-expanded={near}
        inert={!reachable || near}
        onClick={onEnter}
      >
        {drawing}
      </button>

      {(near || done) && (
        <div
          aria-hidden="true"
          className={styles.gate}
          data-open={done}
          style={{ "--stone": `url(${stone.src})` } as CSSProperties}
        >
          <div className={styles.recess}>
            <p>
              {VERSE}
              <span>James 1:12</span>
            </p>
          </div>
          {["left", "right"].map((side) => (
            <div key={side} className={styles.leaf} data-side={side}>
              <div className={styles.face}>
                <div>{drawing}</div>
              </div>
              <div className={styles.back} />
            </div>
          ))}
        </div>
      )}

      {near && !done && (
        <div
          className={styles.reach}
          onPointerDown={drag}
          onPointerMove={(e) => pull.current && locate(e)}
          onPointerUp={release}
          onPointerCancel={release}
        />
      )}

      {hud &&
        near &&
        createPortal(
          <section aria-label="The labyrinth" className={hudStyles.hud}>
            <h2>The labyrinth</h2>
            <p className={hudStyles.extra}>
              Cathedrals set labyrinths into their stone to be walked slowly,
              one turn at a time. There&apos;s only one path, and it always
              reaches the center.
            </p>
            {done ? (
              <p className={styles.told}>
                {VERSE} James 1:12
              </p>
            ) : (
              <p className={`${hudStyles.quiet} ${hudStyles.extra}`}>
                Drag the light along the path, hold an arrow, or let it walk you
                in.
              </p>
            )}
            <p aria-live={done ? "polite" : "off"}>{status}</p>
            <div className={hudStyles.controls}>
              <button
                ref={walk}
                type="button"
                className={hudStyles.main}
                onClick={() => (done ? reset() : setWalking((w) => !w))}
              >
                {done
                  ? "Start over"
                  : walking
                    ? "Pause"
                    : steps > 0
                      ? "Keep walking with me"
                      : "Walk with me"}
              </button>
              {!done && steps > 0 && (
                <button type="button" onClick={reset}>
                  Start over
                </button>
              )}
              <button type="button" onClick={onLeave}>
                Step back
              </button>
            </div>
            {!done && (
              <div role="group" aria-label="Step controls" className={styles.pad}>
                {PAD.map(([name, sign, dx, dy]) => (
                  <button
                    key={name}
                    type="button"
                    aria-label={`Step ${name}`}
                    data-way={name}
                    onPointerDown={press(dx, dy)}
                    onPointerUp={release}
                    onPointerLeave={release}
                    onPointerCancel={release}
                    onClick={(e) => {
                      if (e.detail) return; // pointers steer by holding
                      steer(dx, dy);
                      release();
                    }}
                  >
                    {sign}
                  </button>
                ))}
              </div>
            )}
          </section>,
          hud,
        )}
    </>
  );
}
