"use client";

import { useActionState, useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { createPortal } from "react-dom";
import { leaveMark, type LeaveMarkState } from "@/app/marks/actions";
import type { Mark } from "@/lib/marks";
import hudStyles from "./Hud.module.css";
import styles from "./MarksWall.module.css";

/* Visitors scratch a line into the wall above the labyrinth. A new mark shows
   at once to whoever left it, and to everyone after it is approved. */

/* How tall each of the wall's two columns is, in ems. */
const COLUMN = 23.4;

/** Splits the marks into walls, filling the columns the way the page does. */
function wallsOf(marks: Mark[], heights: Record<number, number>) {
  const walls: Mark[][] = [[]];
  let column = 0;
  let used = 0;
  for (const mark of marks) {
    const height = heights[mark.id] ?? 8; // the tallest a mark can be
    if (used + height > COLUMN) {
      used = 0;
      column += 1;
      if (column === 2) {
        column = 0;
        walls.push([]);
      }
    }
    used += height;
    walls[walls.length - 1].push(mark);
  }
  return walls;
}

// A request that never arrives must not take the page down with it.
async function carve(
  previous: LeaveMarkState,
  formData: FormData,
): Promise<LeaveMarkState> {
  try {
    return await leaveMark(previous, formData);
  } catch {
    return {
      status: "error",
      message: "That didn't go through. Check your connection and try again.",
      typed: {
        name: String(formData.get("name") ?? ""),
        message: String(formData.get("message") ?? ""),
      },
    };
  }
}

export default function MarksWall({
  marks,
  near,
  reachable,
  hud,
  onEnter,
  onLeave,
}: {
  marks: Mark[];
  near: boolean;
  reachable: boolean;
  hud: HTMLElement | null;
  onEnter: () => void;
  onLeave: () => void;
}) {
  const [page, setPage] = useState(0);
  const [state, action, pending] = useActionState<LeaveMarkState, FormData>(
    async (previous, formData) => {
      const next = await carve(previous, formData);
      if (next.status === "success") setPage(0); // where the new mark is
      return next;
    },
    { status: "idle" },
  );
  const name = useRef<HTMLInputElement>(null);

  const mine = state.status === "success" ? state.mark : null;
  // Every mark is set out of sight at the wall's column width and measured, so
  // that a wall never takes more than it can show.
  const ruler = useRef<HTMLUListElement>(null);
  const [heights, setHeights] = useState<Record<number, number>>({});
  const typed = state.status === "error" ? state.typed : undefined;
  const all = useMemo(() => (mine ? [mine, ...marks] : marks), [mine, marks]);
  const walls = wallsOf(all, heights);
  const shown = walls[page] ?? [];

  useEffect(() => {
    let current = true;
    document.fonts.ready.then(() => {
      const list = ruler.current;
      if (!current || !list) return;
      const em = parseFloat(getComputedStyle(list).fontSize);
      const items = [...list.children] as HTMLElement[];
      setHeights(
        Object.fromEntries(
          items.map((item, i) => [all[i].id, (item.offsetHeight + 1) / em]),
        ),
      );
    });
    return () => {
      current = false;
    };
  }, [all]);

  useEffect(() => {
    if (near) name.current?.focus({ preventScroll: true });
  }, [near]);

  return (
    <>
      <div className={styles.wall} inert={!reachable || near}>
        <button type="button" onClick={onEnter}>
          Leave your mark
        </button>
        <ul>
          {shown.map((mark) => (
            <li
              key={mark.id}
              data-new={mark === mine || undefined}
              style={
                {
                  "--tilt": `${((Math.abs(mark.id) * 37) % 9) / 2 - 2}deg`,
                } as CSSProperties
              }
            >
              {mark.message}
              <b>{mark.name}</b>
            </li>
          ))}
        </ul>
        <ul ref={ruler} aria-hidden="true" className={styles.ruler}>
          {all.map((mark) => (
            <li key={mark.id}>
              {mark.message}
              <b>{mark.name}</b>
            </li>
          ))}
        </ul>
      </div>

      {hud &&
        near &&
        createPortal(
          <section aria-label="Leave your mark" className={hudStyles.hud}>
            <h2>Leave your mark</h2>
            <div role="status">
              {mine && (
                <p>
                  It&apos;s in the stone. Everyone else will see it once
                  I&apos;ve approved it.
                </p>
              )}
            </div>
            {!mine && (
              <>
                <p className={hudStyles.extra}>
                  Pilgrims scratched their names into cathedral walls. Add
                  yours, and it stays.
                </p>
                <form action={action} className={styles.form}>
                  <label>
                    Your name
                    <input
                      ref={name}
                      name="name"
                      defaultValue={typed?.name}
                      maxLength={24}
                      autoComplete="given-name"
                      required
                    />
                  </label>
                  <label>
                    Your message
                    <input
                      name="message"
                      defaultValue={typed?.message}
                      maxLength={80}
                      autoComplete="off"
                      required
                    />
                  </label>
                  <label className="sr-only" aria-hidden="true">
                    Website
                    <input name="website" tabIndex={-1} autoComplete="off" />
                  </label>
                  {state.status === "error" && (
                    <p role="alert">{state.message}</p>
                  )}
                  <button
                    type="submit"
                    className={hudStyles.main}
                    disabled={pending}
                  >
                    {pending ? "Carving…" : "Carve it"}
                  </button>
                </form>
              </>
            )}
            <div className={hudStyles.controls}>
              {page < walls.length - 1 && (
                <button type="button" onClick={() => setPage(page + 1)}>
                  Older marks
                </button>
              )}
              {page > 0 && (
                <button type="button" onClick={() => setPage(page - 1)}>
                  Newer marks
                </button>
              )}
              <button type="button" onClick={onLeave}>
                Step back
              </button>
            </div>
          </section>,
          hud,
        )}
    </>
  );
}
