"use client";

import { memo, useEffect, useRef } from "react";
import type { CSSProperties, ReactNode } from "react";
import styles from "./AboutWall.module.css";

/* The About page, cut into the transept wall. Words are carved one after
   another; the two columns are worked at the same time. */

const STEP_MS = 100;
const CUT_MS = 420;
const LEAD_MS = 350;

const at = (i: number) => ({ "--i": i }) as CSSProperties;
const count = (text: string) => text.split(" ").length;

function Cut({ text, from }: { text: string; from: number }) {
  return text.split(" ").map((word, k) => (
    <span key={k}>
      {k > 0 && " "}
      <span className={styles.cut} style={at(from + k)} data-cut={from + k}>
        {word}
      </span>
    </span>
  ));
}

const BIO =
  "I'm a computer science student at UC Davis, working toward my B.S. I build full-stack apps and I'm really interested in machine learning and AI. Right now I'm looking for a Summer 2027 software engineering internship, especially one that touches AI.";

const WEEK = [
  ["Building", "Ball Up Top (App)"],
  ["Learning", "Computer Vision"],
  ["Playing", "Volleyball & Minecraft"],
];

const INTERESTS = [
  [
    "Volleyball",
    "I've been playing volleyball for around 5 years now, and it's the first thing I do when I have free time.",
  ],
  [
    "Basketball",
    "Even though I don't play basketball as much as volleyball, it's my favorite sport to watch. #GOKINGS!",
  ],
  [
    "Theology",
    "I love talking to others about my beliefs and hearing about others'. I also enjoy going to Mass and praying the Rosary.",
  ],
];

const CONTACT =
  "Email is the best way to reach me. I'm happy to talk about internships, projects or anything you saw here.";

const LINKS = [
  { text: "luisolea097@gmail.com", href: "mailto:luisolea097@gmail.com" },
  { text: "GitHub", href: "https://github.com/luisoleaa" },
  {
    text: "LinkedIn",
    href: "https://www.linkedin.com/in/luis-olea-668759295/",
  },
  { text: "Résumé", href: "/Olea Luis Resume.pdf" },
];

// Where each block starts in the carving order.
const weekAt = count(BIO) + 2;
const weekRows = WEEK.map(
  (_, k) =>
    weekAt +
    3 +
    WEEK.slice(0, k).reduce((n, [a, b]) => n + count(a) + count(b), 0),
);
const interestAt = INTERESTS.map(
  (_, k) =>
    4 + INTERESTS.slice(0, k).reduce((n, [, text]) => n + 1 + count(text), 0),
);
const contactAt =
  4 + INTERESTS.reduce((n, [, text]) => n + 1 + count(text), 0) + 1;
const linksAt = contactAt + 3 + count(CONTACT);
const LAST = linksAt + LINKS.length + 2;

/* Stone chips fall from wherever the chisel is. */
function useChips(active: boolean) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = canvas.current;
    const wall = el?.parentElement;
    const ctx = el?.getContext("2d");
    if (!active || !el || !wall || !ctx) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const clear = () => {
      el.width = 0;
      el.height = 0;
    };
    // Measured by offsets, because the wall may still be turning into view.
    const measure = () => {
      el.width = wall.offsetWidth;
      el.height = wall.offsetHeight;
      return [...wall.querySelectorAll<HTMLElement>("[data-cut]")].map(
        (word) => {
          let x = 0;
          let y = word.offsetHeight / 2;
          let node: HTMLElement | null = word;
          while (node && node !== wall) {
            x += node.offsetLeft;
            y += node.offsetTop;
            node = node.offsetParent as HTMLElement | null;
          }
          const start = LEAD_MS + Number(word.dataset.cut) * STEP_MS;
          return { start, x, y, w: word.offsetWidth };
        },
      );
    };
    // Filled in on the first frame, once the text has been sized to the wall.
    let spots: ReturnType<typeof measure> | undefined;
    const end = LEAD_MS + LAST * STEP_MS + CUT_MS;
    let chips: {
      x: number;
      y: number;
      vx: number;
      vy: number;
      r: number;
      born: number;
      light: boolean;
    }[] = [];
    const began = performance.now();
    let last = began;
    let frame = 0;

    const tick = (now: number) => {
      const t = now - began;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      spots ??= measure();
      if (!wall.closest("[data-carved]")) {
        for (const s of spots) {
          const u = (t - s.start) / CUT_MS;
          if (u < 0 || u > 1 || Math.random() > 0.45) continue;
          chips.push({
            x: s.x + s.w * u,
            y: s.y + (Math.random() - 0.5) * 8,
            vx: (Math.random() - 0.35) * 60,
            vy: -30 - Math.random() * 50,
            r: 0.7 + Math.random() * 1.5,
            born: now,
            light: Math.random() > 0.4,
          });
        }
      }
      chips = chips.filter((c) => now - c.born < 1000);
      ctx.clearRect(0, 0, el.width, el.height);
      for (const c of chips) {
        c.vy += 520 * dt;
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        ctx.globalAlpha = 1 - (now - c.born) / 1000;
        ctx.fillStyle = c.light ? "#f3e4cd" : "#6b4f3c";
        ctx.fillRect(c.x, c.y, c.r * 2, c.r * 1.4);
      }
      if (t < end || chips.length) frame = requestAnimationFrame(tick);
      else clear();
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      clear();
    };
  }, [active]);

  return canvas;
}

function AboutWall({
  carving,
  children,
  end,
  onWrite,
  onMark,
}: {
  carving: boolean;
  /** Shown on the bare stone until the carving starts. */
  children: ReactNode;
  /** Closes the text. */
  end: ReactNode;
  onWrite: () => void;
  onMark: () => void;
}) {
  const chips = useChips(carving);

  return (
    <div className={styles.text}>
      <div className={styles.column}>
        <h2 className={styles.title}>About</h2>
        <p className={styles.creed}>
          I care about equity and fairness, and I like projects that help
          people directly.
        </p>
        <div className={styles.first}>
          {!carving && <div className={styles.before}>{children}</div>}
          <div className={styles.carved}>
            <p>
              <Cut text={BIO} from={0} />
            </p>
            <h3>
              <Cut text="This week" from={weekAt} />
            </h3>
            <dl className={styles.week}>
              {WEEK.map(([label, value], k) => (
                <div key={label}>
                  <dt>
                    <Cut text={label} from={weekRows[k]} />
                  </dt>
                  <dd>
                    <Cut text={value} from={weekRows[k] + 1} />
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>

      <div className={`${styles.column} ${styles.carved}`}>
        <h3>
          <Cut text="Off the keyboard" from={0} />
        </h3>
        {INTERESTS.map(([title, text], k) => (
          <div key={title}>
            <h4>
              <Cut text={title} from={interestAt[k]} />
            </h4>
            <p>
              <Cut text={text} from={interestAt[k] + 1} />
            </p>
          </div>
        ))}
        <h3 id="contact">
          <Cut text="Get in touch" from={contactAt} />
        </h3>
        <p>
          <Cut text={CONTACT} from={contactAt + 3} />
        </p>
        <ul className={styles.links}>
          {LINKS.map(({ text, href }, k) => (
            <li key={text}>
              <a
                href={href}
                className={styles.cut}
                style={at(linksAt + k)}
                data-cut={linksAt + k}
                {...(href.startsWith("http") && {
                  target: "_blank",
                  rel: "noopener noreferrer",
                })}
                {...(href.endsWith(".pdf") && { download: true })}
              >
                {text}
              </a>
            </li>
          ))}
          <li>
            <button
              type="button"
              className={styles.cut}
              style={at(linksAt + LINKS.length)}
              data-cut={linksAt + LINKS.length}
              onClick={onWrite}
            >
              Write a message
            </button>
          </li>
          <li>
            <button
              type="button"
              className={styles.cut}
              style={at(linksAt + LINKS.length + 1)}
              data-cut={linksAt + LINKS.length + 1}
              onClick={onMark}
            >
              Leave your mark
            </button>
          </li>
        </ul>
        <div className={styles.end}>{end}</div>
      </div>
      <canvas ref={chips} aria-hidden="true" className={styles.chips} />
    </div>
  );
}

export default memo(AboutWall);
