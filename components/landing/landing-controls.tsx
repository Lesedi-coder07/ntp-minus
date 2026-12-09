"use client";

import { Moon, Pause, Play, Sun } from "lucide-react";
import Image from "next/image";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import styles from "@/app/landing.module.css";

const ThemeContext = createContext({ isDark: false, toggleTheme: () => {} });

export function LandingTheme({ children, className }: { children: ReactNode; className: string }) {
  const [theme, setTheme] = useState<"light" | "dark">("light");

  useEffect(() => {
    const storedTheme = localStorage.getItem("darkMode");
    const isDark = storedTheme === null
      ? window.matchMedia("(prefers-color-scheme: dark)").matches
      : storedTheme === "true";
    setTheme(isDark ? "dark" : "light");
  }, []);

  const isDark = theme === "dark";

  function toggleTheme() {
    setTheme(isDark ? "light" : "dark");
    localStorage.setItem("darkMode", String(!isDark));
  }

  return (
    <ThemeContext.Provider value={{ isDark, toggleTheme }}>
      <div className={`${styles.landing} ${className}`} data-theme={theme}>
        {children}
      </div>
    </ThemeContext.Provider>
  );
}

export function ThemeToggle() {
  const { isDark, toggleTheme } = useContext(ThemeContext);
  const label = isDark ? "Switch to light mode" : "Switch to dark mode";

  return (
    <button type="button" className={styles.themeToggle} onClick={toggleTheme} aria-label={label} title={label}>
      {isDark ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
    </button>
  );
}

export function HeroMedia() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [unavailable, setUnavailable] = useState(false);

  async function togglePlayback() {
    const video = videoRef.current;
    if (!video) return;

    if (!video.paused) {
      video.pause();
      return;
    }

    try {
      await video.play();
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) {
        setUnavailable(true);
      }
    }
  }

  const label = playing ? "Pause hero animation" : "Play hero animation";

  return (
    <div className={styles.heroMedia}>
      <Image
        src="/hero-landscape.jpg"
        alt="Wildflowers and a small cabin in a sunlit mountain valley."
        fill
        priority
        sizes="(max-aspect-ratio: 4/3) 133vh, 100vw"
      />
      <video
        ref={videoRef}
        src="/hero-landscape.mp4"
        className={styles.heroVideo}
        data-playing={playing}
        preload="none"
        muted
        loop
        playsInline
        aria-hidden="true"
        onPlaying={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onError={() => {
          setPlaying(false);
          setUnavailable(true);
        }}
      />
      {!unavailable && (
        <button type="button" className={styles.playbackToggle} onClick={togglePlayback} aria-label={label} title={label}>
          {playing ? <Pause size={17} aria-hidden="true" /> : <Play size={17} aria-hidden="true" />}
        </button>
      )}
    </div>
  );
}
