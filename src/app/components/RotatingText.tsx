"use client";

import { useState, useEffect } from "react";

const PHRASES = [
  "instant answers.",
  "happy guests.",
  "peaceful nights.",
  "5-star reviews.",
];

export default function RotatingText() {
  const [index, setIndex] = useState(0);
  const [fade, setFade] = useState(true);

  useEffect(() => {
    const interval = setInterval(() => {
      setFade(false);
      setTimeout(() => {
        setIndex((prev) => (prev + 1) % PHRASES.length);
        setFade(true);
      }, 400);
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  return (
    <span
      className={`lp-rotating-text ${fade ? "lp-rotating-in" : "lp-rotating-out"}`}
    >
      <span className="lp-highlight">{PHRASES[index]}</span>
    </span>
  );
}
