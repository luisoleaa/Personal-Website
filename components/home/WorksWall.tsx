"use client";

import { memo, useEffect, useRef } from "react";
import type { CSSProperties, ReactNode } from "react";
import Image from "next/image";
import { createPortal } from "react-dom";
import AsciiArt from "@/components/common/AsciiArt";
import type { Project } from "@/components/portfolio/types";
import { CANDLE_CLASSES, candleRack, toLayers } from "@/lib/ascii";
import type { Room } from "@/lib/room";
import hudStyles from "./Hud.module.css";
import styles from "./WorksWall.module.css";

/* The Portfolio page: a line on the wall, a rack of candles, and a project in
   each choir stall below. */

export const SEATS = 8;
// The pew has one more, but many screens cut it off, so no project sits there.
const STALLS = SEATS + 1;
const at = (i: number) => ({ "--i": i }) as CSSProperties;

export const WorksText = memo(function WorksText({
  open,
  projects,
  candles,
  children,
  end,
  onSit,
  onMore,
}: {
  open: boolean;
  projects: Project[];
  candles: Room["candles"];
  /** Shown until the wall is opened. */
  children: ReactNode;
  end: ReactNode;
  onSit: (seat: number) => void;
  /** Present when there are more projects than seats. */
  onMore?: () => void;
}) {
  const lit = candles.days.filter(Boolean).length;
  const { chars, kinds } = candleRack(candles.days);
  const rack = toLayers(chars, kinds, CANDLE_CLASSES);
  return (
    <div className={styles.text}>
      <div>
        <h2>Works</h2>
        <p className={styles.copy}>
          Everything I&apos;ve built, from a neural network that plays Tetris
          to web apps people use for real work.
        </p>
        {open ? (
          <>
            <p className={styles.hint}>
              {projects.length
                ? "Choose a seat to see its project."
                : "The seats are empty for now. Please come back soon."}
            </p>
            <ul className={styles.list}>
              {projects.map((project, k) => (
                <li key={project.id}>
                  <button
                    type="button"
                    data-project={k}
                    onClick={() => onSit(k)}
                  >
                    {project.name}
                  </button>
                </li>
              ))}
            </ul>
            <div className={styles.end}>
              {end}
              {onMore && (
                <button type="button" onClick={onMore}>
                  More projects
                </button>
              )}
            </div>
          </>
        ) : (
          <div className={styles.before}>{children}</div>
        )}
      </div>

      <div className={styles.candles} data-open={open}>
        <h3>Candles</h3>
        <p>
          One for each day I pushed code over the last twelve weeks. {lit} of{" "}
          {candles.days.length} are lit.
          {!candles.live &&
            " (A sample pattern: live GitHub data is unavailable right now.)"}
        </p>
        <div className={styles.rack}>
          <AsciiArt layers={rack} fontSize="min(1.98cqw, 0.52em)" />
        </div>
      </div>
    </div>
  );
});

export default function WorksSeats({
  open,
  reachable,
  listed,
  projects,
  seat,
  hud,
  onSit,
  onLeave,
}: {
  open: boolean;
  reachable: boolean;
  /** The projects are also listed on the wall, so the keyboard skips these. */
  listed: boolean;
  projects: Project[];
  /** The stall the visitor has walked up to. */
  seat: number | null;
  hud: HTMLElement | null;
  onSit: (seat: number) => void;
  onLeave: () => void;
}) {
  const project = seat === null ? undefined : projects[seat];
  const heading = useRef<HTMLHeadingElement>(null);
  const seats = useRef<HTMLUListElement>(null);
  const last = useRef<number | null>(null);

  // Focus follows the visitor to the stall and back.
  useEffect(() => {
    if (seat !== null) heading.current?.focus({ preventScroll: true });
    else if (last.current !== null) {
      const back = listed
        ? document.querySelector<HTMLElement>(`[data-project="${last.current}"]`)
        : seats.current?.querySelectorAll("button")[last.current];
      back?.focus({ preventScroll: true });
    }
    last.current = seat;
  }, [seat, listed]);

  useEffect(() => {
    if (seat === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (!by) return;
      e.preventDefault();
      const next = seat + by;
      if (next >= 0 && next < projects.length) onSit(next);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [seat, projects.length, onSit]);

  return (
    <>
      {open && (
        <ul
          ref={seats}
          className={styles.seats}
          aria-label="Projects"
          aria-hidden={listed || undefined}
          inert={!reachable || seat !== null}
        >
          {projects.map((p, k) => (
            <li key={p.id} style={at(k)}>
              <button
                type="button"
                tabIndex={listed ? -1 : undefined}
                onClick={() => onSit(k)}
              >
                <span className={styles.picture}>
                  {p.image ? (
                    <Image
                      src={p.image}
                      alt=""
                      fill
                      sizes="320px"
                      draggable={false}
                    />
                  ) : (
                    <span aria-hidden="true">{p.emblem}</span>
                  )}
                </span>
                <span className={styles.name}>{p.name}</span>
              </button>
            </li>
          ))}
          {Array.from({ length: STALLS - projects.length }, (_, k) => (
            <li
              key={`open-${k}`}
              className={styles.vacant}
              style={at(projects.length + k)}
            >
              <span>Coming soon</span>
            </li>
          ))}
        </ul>
      )}

      {hud &&
        project &&
        seat !== null &&
        createPortal(
          <section
            key={project.id}
            aria-label={project.name}
            className={hudStyles.hud}
          >
            <h2 ref={heading} tabIndex={-1}>
              {project.name}
            </h2>
            <p>{project.date}</p>
            <p>{project.description}</p>
            {project.skills && (
              <p className={hudStyles.quiet}>Built with {project.skills}</p>
            )}
            <div className={hudStyles.controls}>
              {/^https?:/.test(project.link ?? "") && (
                <a
                  href={project.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={hudStyles.main}
                >
                  View project
                </a>
              )}
              {seat > 0 && (
                <button type="button" onClick={() => onSit(seat - 1)}>
                  Previous
                </button>
              )}
              {seat < projects.length - 1 && (
                <button type="button" onClick={() => onSit(seat + 1)}>
                  Next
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
