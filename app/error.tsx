"use client";

import { useEffect } from "react";
import styles from "./error.module.css";

export default function ErrorPage({ error }: { error: Error }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className={styles.dark}>
      <h1>The candles went out</h1>
      <p>Something went wrong while loading this page.</p>
      <div>
        <button type="button" onClick={() => window.location.reload()}>
          Try again
        </button>
        <a href="/Olea Luis Resume.pdf" download>
          Download résumé
        </a>
      </div>
    </main>
  );
}
