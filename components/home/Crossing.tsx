"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties, MouseEvent, ReactNode } from "react";
import Image from "next/image";
import type { StaticImageData } from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import ContactForm from "@/components/about/ContactForm";
import front from "@/public/crossing/front.webp";
import left from "@/public/crossing/left.webp";
import right from "@/public/crossing/right.webp";
import back from "@/public/crossing/back.webp";
import type { Room } from "@/lib/room";
import AboutWall from "./AboutWall";
import MarksWall from "./MarksWall";
import WorksSeats, { SEATS, WorksText } from "./WorksWall";
import WallLabyrinth, { LabyrinthMark } from "./WallLabyrinth";
import styles from "./Crossing.module.css";

/* The visitor stands at one fixed point. Four renders taken from that point are
   the walls of a CSS 3D box, and turning rotates the box around the viewer.
   The turn is driven by a real horizontal scroller, so swipes and trackpads
   work natively. Views: 0 = left (portfolio), 1 = ahead (home), 2 = right.
   Each view is also a page: /portfolio and /about are this same room, already
   turned, with that wall's contents appearing. */

const WORKS = 0;
const HOME = 1;
const ABOUT = 2;
const PATHS = ["/portfolio", "/", "/about"];

/** What the visitor has walked up to: a stall by number, or one of these. */
type Near = "labyrinth" | "marks" | number;
const TURN_MS = 1150;

const ease = (t: number) =>
  t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2;

function Wall({
  image,
  side,
  first = false,
  close = false,
  children,
}: {
  image: StaticImageData;
  side: "front" | "left" | "right" | "back";
  first?: boolean;
  /** Seen from up close, so it needs a sharper copy. */
  close?: boolean;
  children?: ReactNode;
}) {
  return (
    <div
      className={`${styles.wall} ${styles[side]}`}
      // Keeps the text readable if the picture is ever late or missing.
      style={{ backgroundImage: `url("${image.blurDataURL}")` }}
    >
      <Image
        src={image}
        alt=""
        fill
        sizes={
          close
            ? "2880px"
            : "(max-width: 700px) 900px, (max-aspect-ratio: 9/10) 180vh, 112vw"
        }
        placeholder="blur"
        // Decoded before it is painted, so a wall is never drawn without it.
        decoding="sync"
        draggable={false}
        preload={first}
        loading={first ? undefined : "eager"}
      />
      {children}
    </div>
  );
}

function Arrow({ flip = false }: { flip?: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 28 12"
      width="28"
      height="12"
      className={styles.arrow}
      style={flip ? { transform: "scaleX(-1)" } : undefined}
    >
      <path
        d="M1 6h25M20 1c1 3 3 4.5 6 5-3 .5-5 2-6 5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function Crossing({ projects, candles, marks }: Room) {
  const scroller = useRef<HTMLElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const raf = useRef(0);
  const scene = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLElement>(null);
  const letter = useRef<HTMLDialogElement>(null);
  const works = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const start = Math.max(0, PATHS.indexOf(useState(usePathname())[0]));
  const target = useRef(start);
  const [view, setView] = useState(start);
  const [lit, setLit] = useState(false);
  // Walls whose contents have been called up, by view.
  const [opened, setOpened] = useState([start === WORKS, true, start === ABOUT]);
  const [hurried, setHurried] = useState([false, false, false]);
  const [near, setNear] = useState<Near | null>(null);
  const [narrow, setNarrow] = useState(false);
  const [listed, setListed] = useState(false);
  const [shelf, setShelf] = useState(0);
  const [hud, setHud] = useState<HTMLElement | null>(null);
  // The same facts for the event handlers, which are attached once.
  const now = useRef({ opened, near, view });

  const shelves = Math.max(1, Math.ceil(projects.length / SEATS));
  const seated = useMemo(
    () => projects.slice(shelf * SEATS, (shelf + 1) * SEATS),
    [projects, shelf],
  );

  const stop = useCallback(() => {
    cancelAnimationFrame(raf.current);
    raf.current = 0;
    if (scroller.current) scroller.current.style.scrollSnapType = "";
  }, []);

  const turnTo = useCallback(
    (next: number) => {
      const el = scroller.current;
      if (!el) return;
      stop();
      const to = Math.max(0, Math.min(2, next));
      target.current = to;
      const from = el.scrollLeft;
      const end = to * el.clientWidth;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        el.scrollLeft = end;
        return;
      }
      el.style.scrollSnapType = "none";
      const start = performance.now();
      const step = (now: number) => {
        const t = Math.min(1, (now - start) / TURN_MS);
        el.scrollLeft = from + (end - from) * ease(t);
        if (t < 1) raf.current = requestAnimationFrame(step);
        else {
          stop();
          el.dispatchEvent(new Event("scroll"));
        }
      };
      raf.current = requestAnimationFrame(step);
    },
    [stop],
  );

  /* Step up to a wall: scale and shift the scene so that whatever is being
     read fills the window, and size the text to its wall. Lengths on a wall are
     in multiples of p, as in the stylesheet. */
  const frame = useCallback(() => {
    const room = scene.current;
    const about = panel.current;
    const stalls = works.current;
    if (!room || !about || !stalls || !box.current) return;
    const vw = room.clientWidth;
    const vh = room.clientHeight;
    const p = (about.parentElement?.offsetWidth ?? 0) / 2;
    const horizon = box.current.offsetTop;
    if (!p) return;
    const tall = vw / vh < 0.8;
    const nav = 68;
    const height = vh - nav - 14;
    const smallest = tall ? 17 : 15.5;

    const look = (x: number, y: number, s: number, toX: number, toY: number) =>
      `translate(${toX - s * (vw / 2 + x - p)}px, ${toY - s * (horizon + y - 1.1 * p)}px) scale(${s})`;

    /* Sizes the text in el to a wall area from its top down to `foot`, seen at
       the scale that shows x0 to x1, and returns how to look at it. */
    const settle = (
      el: HTMLElement,
      top: number,
      x0: number,
      x1: number,
      foot: number,
      bottom = foot,
    ) => {
      const fit = parseFloat(el.style.getPropertyValue("--fit")) || 1;
      const em = (parseFloat(getComputedStyle(el).fontSize) || 16) / fit;
      const across = vw / (x1 - x0);
      let s = Math.min(across, height / (bottom - top));
      if (s * em < smallest) s = Math.min(across, smallest / em);
      el.dataset.more = "false"; // drops the padding that scrolling adds
      const shown = Math.min(foot - top, height / s);
      el.style.height = `${shown}px`;
      let size = tall ? 1 : 1.3;
      el.style.setProperty("--fit", `${size}`);
      while (
        !tall &&
        el.scrollHeight > el.clientHeight + 1 &&
        size * em * s > smallest
      ) {
        size -= 0.02;
        el.style.setProperty("--fit", `${size}`);
      }
      el.dataset.more = String(el.scrollHeight > el.clientHeight + 1);
      const seen = Math.min(bottom - top, height / s);
      return look((x0 + x1) / 2, top + seen / 2, s, vw / 2, nav + height / 2);
    };

    /* Walks up to one spot, leaving room for the text beside or below it. */
    const approach = (x: number, y: number, w: number, h: number) => {
      const s = Math.min(
        (tall ? vw * 0.94 : vw * 0.5) / (w * p),
        // The text panel starts at 46% of a tall screen.
        (tall ? vh * 0.46 - nav - 12 : vh - nav - 40) / (h * p),
        tall ? 9 : 2.8,
      );
      return look(
        x * p,
        y * p,
        s,
        tall ? vw / 2 : Math.min(vw * 0.76, vw * 0.96 - (s * w * p) / 2),
        tall ? nav + (s * h * p) / 2 : nav + (vh - nav) / 2 - 8,
      );
    };

    const { near: spot, opened: open, view: facing } = now.current;
    // Once opened, a text moves up to the full height of its wall, which the
    // stylesheet animates, so its final place is worked out here.
    const topOf = (el: HTMLElement, wall: number, high: number) =>
      open[wall] ? high * p : el.offsetTop;
    const stallsTop = topOf(stalls, WORKS, 0.455);

    // The labyrinth stays in the picture unless that makes the text small.
    const left = about.offsetLeft - (tall ? 20 : 0.04 * p);
    const isNarrow = tall || vw / (1.89 * p - left) < 0.95;
    const right = about.offsetLeft + about.offsetWidth + (tall ? 20 : 0.02 * p);
    const readAbout = settle(
      about,
      topOf(about, ABOUT, 0.475),
      left,
      isNarrow ? right : 1.89 * p,
      1.235 * p,
    );

    // The stalls stay in the picture unless they would be too small to use.
    const isListed = tall || height / (1.31 * p - stallsTop) < 0.8;
    stalls.dataset.listed = String(isListed);
    const readWorks = settle(
      stalls,
      stallsTop,
      stalls.offsetLeft - (tall ? 20 : 0.06 * p),
      stalls.offsetLeft + stalls.offsetWidth + (tall ? 20 : 0.02 * p),
      0.8 * p,
      isListed && !tall ? 0.8 * p : 1.31 * p,
    );

    setNarrow(isNarrow);
    setListed(isListed);
    room.style.transform =
      spot === "labyrinth"
        ? approach(1.745, 0.99, 0.25, 0.25)
        : spot === "marks"
          ? approach(1.799, 0.672, 0.375, 0.39)
          : spot !== null
            ? approach(0.7215 + 0.1552 * spot, 1.05, 0.165, 0.31)
            : facing === ABOUT && open[ABOUT]
              ? readAbout
              : facing === WORKS && open[WORKS]
                ? readWorks
                : "";
  }, []);

  useEffect(() => {
    now.current = { opened, near, view };
    frame();
  }, [opened, near, view, listed, seated, frame]);

  useEffect(() => {
    document.fonts.ready.then(frame);
  }, [frame]);

  const open = useCallback((wall: number) => {
    setNear(null);
    setOpened((all) => all.map((was, k) => was || k === wall));
    if (window.location.pathname !== PATHS[wall]) {
      window.history.pushState(null, "", PATHS[wall]);
    }
  }, []);
  const hurry = (wall: number) =>
    setHurried((all) => all.map((was, k) => was || k === wall));
  const enterLabyrinth = useCallback(() => {
    opener.current = document.activeElement as HTMLElement | null;
    setNear("labyrinth");
  }, []);
  const enterMarks = useCallback(() => {
    opener.current = document.activeElement as HTMLElement | null;
    setNear("marks");
  }, []);
  // Stepping back returns the keyboard to whatever was pressed to come here.
  useEffect(() => {
    if (near !== null || !opener.current) return;
    if (now.current.view === ABOUT) {
      opener.current.focus({ preventScroll: true });
    }
    opener.current = null;
  }, [near]);
  const stepBack = useCallback(() => setNear(null), []);
  const write = useCallback(() => letter.current?.showModal(), []);

  useEffect(() => {
    const el = scroller.current;
    if (!el) return;

    const apply = () => {
      const position = el.scrollLeft / el.clientWidth;
      box.current?.style.setProperty("--yaw", `${(position - HOME) * 90}deg`);
      el.style.setProperty("--turned", `${Math.abs(position - HOME)}`);
      const nearest = Math.round(position);
      // Not exactly whole when the page is zoomed: clientWidth is rounded.
      const settled = Math.abs(position - nearest) < 0.01 && !raf.current;
      if (!raf.current) target.current = nearest;
      setView(nearest);
      if (nearest !== now.current.view) setNear(null);
      // Once at rest, the address says which page this is. Each turn is a step
      // in the history, so Back and Forward retrace them.
      if (settled) {
        frame();
        const here = now.current.opened[nearest] ? PATHS[nearest] : "/";
        const { pathname } = window.location;
        if (pathname !== here && PATHS.includes(pathname)) {
          window.history.pushState(null, "", here);
        }
      }
    };

    // Back and forward turn the room.
    const onPop = () => {
      const wall = PATHS.indexOf(window.location.pathname);
      if (wall < 0) return;
      setNear(null);
      setOpened((all) => all.map((was, k) => was || k === wall));
      turnTo(wall);
    };

    // A resize changes the scroll width, so hold the current view in place.
    const hold = () => {
      stop();
      // A link to #contact scrolls every box around it, this one included.
      stage.current?.scrollTo(0, 0);
      el.scrollLeft = target.current * el.clientWidth;
      apply();
      frame();
    };

    let wheelLock = 0;
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      if (now.current.near !== null || letter.current?.open) return;
      // A long inscription scrolls first; turning takes over at its ends.
      const facing = now.current.view;
      const text = facing === WORKS ? works.current : panel.current;
      if (text && e.target instanceof Node && text.contains(e.target)) {
        const room = text.scrollHeight - text.clientHeight;
        const left = e.deltaY > 0 ? room - text.scrollTop : text.scrollTop;
        if (now.current.opened[facing] && left > 1) {
          wheelLock = e.timeStamp + 400;
          return;
        }
      }
      e.preventDefault();
      // What is left of a flick keeps the lock on, so that each turn takes a
      // pause and a new gesture.
      if (e.timeStamp < wheelLock) {
        wheelLock = Math.max(wheelLock, e.timeStamp + 200);
        return;
      }
      if (Math.abs(e.deltaY) < 8) return;
      wheelLock = e.timeStamp + TURN_MS + 150;
      turnTo(target.current + Math.sign(e.deltaY));
    };

    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (letter.current?.open) return;
      if (now.current.near !== null) {
        if (e.key === "Escape") setNear(null);
        return;
      }
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        turnTo(target.current - 1);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        turnTo(target.current + 1);
      } else if (e.key === "Escape") {
        setLit(false);
      }
    };

    hold();
    const observer = new ResizeObserver(hold);
    observer.observe(el);
    el.addEventListener("scroll", apply, { passive: true });
    el.addEventListener("wheel", onWheel, { passive: false });
    el.addEventListener("touchstart", stop, { passive: true });
    window.addEventListener("keydown", onKey);
    window.addEventListener("popstate", onPop);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(raf.current);
      el.removeEventListener("scroll", apply);
      el.removeEventListener("wheel", onWheel);
      el.removeEventListener("touchstart", stop);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("popstate", onPop);
    };
  }, [stop, turnTo, frame]);

  // The links keep a real destination, so they still work before hydration.
  const turnLink = (to: number) => (e: MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    turnTo(to);
  };

  /** A link to one of the pages: turns to its wall and calls up its contents. */
  const openLink = (wall: number) => (e: MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    turnLink(wall)(e);
    open(wall);
  };

  const turnRight = useMemo(
    () => (
      <button
        type="button"
        className={styles.turn}
        onClick={() => turnTo(HOME)}
      >
        Turn back
        <Arrow />
      </button>
    ),
    [turnTo],
  );
  const moreProjects = useCallback(
    () => setShelf((k) => (k + 1) % shelves),
    [shelves],
  );

  const turnBack = useMemo(
    () => (
      <span className={styles.leave}>
        <button
          type="button"
          className={styles.turn}
          onClick={() => turnTo(HOME)}
        >
          <Arrow flip />
          Turn back
        </button>
        <button
          type="button"
          className={styles.mini}
          aria-label="The labyrinth"
          onClick={enterLabyrinth}
        >
          <LabyrinthMark />
        </button>
      </span>
    ),
    [turnTo, enterLabyrinth],
  );

  return (
    <main
      ref={scroller}
      className={styles.scroller}
      data-lit={lit}
      data-opened={opened[view] && view !== HOME}
      data-near={near !== null || undefined}
      data-narrow={narrow || undefined}
    >
      <div className={styles.track}>
        <div ref={stage} className={styles.stage}>
          {/* Cuts the name into the stone: shade inside the upper edge of each
              letter, light on the lower lip. */}
          <svg aria-hidden="true" width="0" height="0" className={styles.defs}>
            <filter id="cut" x="-2%" y="-5%" width="104%" height="112%" colorInterpolationFilters="sRGB">
              <feOffset in="SourceAlpha" dx="2" dy="4" result="moved" />
              <feGaussianBlur in="moved" stdDeviation="2" result="soft" />
              <feComposite in="SourceAlpha" in2="soft" operator="out" result="inner" />
              <feFlood floodColor="#160405" floodOpacity="0.85" />
              <feComposite in2="inner" operator="in" result="shade" />
              <feMerge>
                <feMergeNode in="SourceGraphic" />
                <feMergeNode in="shade" />
              </feMerge>
            </filter>
          </svg>
          <div ref={scene} className={styles.scene}>
            <div
              ref={box}
              className={styles.box}
              style={
                start === HOME
                  ? undefined
                  : ({ "--yaw": `${(start - HOME) * 90}deg` } as CSSProperties)
              }
            >
              <div className={styles.settle}>
                <Wall image={front} side="front" first={start === HOME}>
                  <div className={styles.dusk} aria-hidden="true" />
                  <button
                    type="button"
                    className={styles.window}
                    aria-label="The window"
                    aria-expanded={lit}
                    aria-controls="verse"
                    inert={view !== HOME}
                    onClick={() => setLit((v) => !v)}
                  />
                  <div className={styles.screen} inert={view !== HOME || lit}>
                    <h1 className={styles.name}>Luis Olea</h1>
                    <div className={styles.intro}>
                      <p className={styles.lead}>
                        Full-stack developer with an interest in machine
                        learning and AI.
                      </p>
                      <p>Computer science, UC Davis</p>
                    </div>
                    <a
                      href="/Olea Luis Resume.pdf"
                      download
                      className={styles.resume}
                    >
                      Download résumé
                    </a>
                  </div>
                  <div className={styles.ways} inert={view !== HOME || lit}>
                    <Link
                      href="/portfolio"
                      className={styles.turn}
                      onClick={turnLink(WORKS)}
                    >
                      <Arrow flip />
                      See my work
                    </Link>
                    <Link
                      href="/about"
                      className={styles.turn}
                      onClick={turnLink(ABOUT)}
                    >
                      <Arrow />
                      About me
                    </Link>
                  </div>
                  <div id="verse" className={styles.verse} aria-live="polite">
                    {lit && (
                      <>
                        <p>The LORD is my shepherd; I shall not want.</p>
                        <p className={styles.ref}>Psalm 23:1</p>
                      </>
                    )}
                  </div>
                </Wall>

                <Wall
                  image={left}
                  side="left"
                  first={start === WORKS}
                  close={typeof near === "number"}
                >
                  <section
                    ref={works}
                    className={styles.works}
                    aria-label="Portfolio"
                    data-reading={opened[WORKS]}
                    inert={view !== WORKS || near !== null}
                  >
                    <WorksText
                      open={opened[WORKS]}
                      projects={seated}
                      candles={candles}
                      onSit={setNear}
                      onMore={shelves > 1 ? moreProjects : undefined}
                      end={turnRight}
                    >
                      <div className={styles.armLinks}>
                        <Link
                          href="/portfolio"
                          className={styles.enter}
                          onClick={openLink(WORKS)}
                        >
                          Open the portfolio
                        </Link>
                        {turnRight}
                      </div>
                    </WorksText>
                  </section>
                  <WorksSeats
                    open={opened[WORKS]}
                    reachable={view === WORKS}
                    listed={listed}
                    projects={seated}
                    seat={typeof near === "number" ? near : null}
                    hud={hud}
                    onSit={setNear}
                    onLeave={stepBack}
                  />
                </Wall>

                <Wall
                  image={right}
                  side="right"
                  first={start === ABOUT}
                  close={near === "labyrinth" || near === "marks"}
                >
                  <section
                    ref={panel}
                    className={styles.about}
                    aria-label="About"
                    data-reading={opened[ABOUT]}
                    data-carved={hurried[ABOUT] || undefined}
                    inert={view !== ABOUT || near !== null}
                    onPointerDown={
                      opened[ABOUT] ? () => hurry(ABOUT) : undefined
                    }
                  >
                    <AboutWall
                      carving={opened[ABOUT]}
                      onWrite={write}
                      onMark={enterMarks}
                      end={turnBack}
                    >
                      <div className={styles.armLinks}>
                        <Link
                          href="/about"
                          className={styles.enter}
                          onClick={openLink(ABOUT)}
                        >
                          Read about me
                        </Link>
                        {turnBack}
                      </div>
                    </AboutWall>
                  </section>
                  <MarksWall
                    marks={marks}
                    near={near === "marks"}
                    reachable={view === ABOUT && near === null && !narrow}
                    hud={hud}
                    onEnter={enterMarks}
                    onLeave={stepBack}
                  />
                  <WallLabyrinth
                    near={near === "labyrinth"}
                    reachable={view === ABOUT && near === null && !narrow}
                    hud={hud}
                    onEnter={enterLabyrinth}
                    onLeave={stepBack}
                  />
                  <div aria-hidden="true" className={styles.alcove} />
                </Wall>

                <Wall image={back} side="back" />
              </div>
            </div>
          </div>

          <div ref={setHud} className={styles.hud} />

          <nav aria-label="Primary" className={styles.nav}>
            <Link
              href="/portfolio"
              aria-current={
                view === WORKS && opened[WORKS] ? "page" : undefined
              }
              data-facing={view === WORKS || undefined}
              onClick={openLink(WORKS)}
            >
              Portfolio
            </Link>
            <Link
              href="/"
              aria-current={view !== HOME && opened[view] ? undefined : "page"}
              data-facing={view === HOME || undefined}
              onClick={turnLink(HOME)}
            >
              Home
            </Link>
            <Link
              href="/about"
              aria-current={
                view === ABOUT && opened[ABOUT] ? "page" : undefined
              }
              data-facing={view === ABOUT || undefined}
              onClick={openLink(ABOUT)}
            >
              About
            </Link>
          </nav>

          <footer className={styles.footer}>
            <span>Davis, California, MMXXVI</span>
            <span>Now building Ball Up Top (App)</span>
          </footer>

          <dialog
            ref={letter}
            className={styles.letter}
            aria-labelledby="letter-title"
          >
            <h2 id="letter-title">Write a message</h2>
            <ContactForm />
            <form method="dialog">
              <button type="submit" className={styles.turn}>
                Close
              </button>
            </form>
          </dialog>
        </div>
        <i className={styles.stop} />
        <i className={styles.stop} />
        <i className={styles.stop} />
      </div>
    </main>
  );
}
