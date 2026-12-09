"use client";

import { Pause, Play } from "lucide-react";
import Image from "next/image";
import { useRef, useState } from "react";
import styles from "@/app/landing.module.css";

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
