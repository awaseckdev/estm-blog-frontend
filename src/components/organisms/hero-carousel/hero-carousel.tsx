"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import styles from "./hero-carousel.module.css";

const slides = [
  { src: "/estm/campus-1.png", alt: "Vue du campus de l’ESTM" },
  { src: "/estm/campus-2.png", alt: "Campus de l’ESTM" },
  { src: "/estm/campus-3.png", alt: "Bâtiments du campus de l’ESTM" },
] as const;

export function HeroCarousel() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (isPaused) return;

    const timer = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % slides.length);
    }, 5000);

    return () => window.clearInterval(timer);
  }, [isPaused]);

  return (
    <div
      className={styles.carousel}
      aria-roledescription="carrousel"
      aria-label="Images officielles de l’ESTM"
    >
      {slides.map((slide, index) => (
        <div
          className={`${styles.slide} ${index === activeIndex ? styles.active : ""}`}
          key={slide.src}
          aria-hidden={index !== activeIndex}
        >
          <Image
            src={slide.src}
            alt={slide.alt}
            fill
            priority={index === 0}
            sizes="(max-width: 46rem) 100vw, 1200px"
          />
        </div>
      ))}
      <div className={styles.overlay} />
      <button
        type="button"
        className={styles.pause}
        onClick={() => setIsPaused((paused) => !paused)}
        aria-label={isPaused ? "Reprendre le défilement" : "Mettre le défilement en pause"}
        aria-pressed={isPaused}
      >
        {isPaused ? "▶" : "Ⅱ"}
      </button>
    </div>
  );
}
