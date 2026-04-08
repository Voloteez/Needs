"use client";

import { useState, useEffect } from "react";
import Image from "next/image";

const SLIDE_IMAGES = [
  { src: "/hero-bg-house.webp", alt: "Scenery" },
  { src: "/hero-bg.jpg", alt: "Accommodation" },
  { src: "/hero.png", alt: "Property" },
];

export default function HeroGuideImageCard() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setIndex((i) => (i + 1) % SLIDE_IMAGES.length);
    }, 3500);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="hero3-guide-card hero3-guide-card--image">
      <div className="hero3-guide-card-slides">
        {SLIDE_IMAGES.map((img, i) => (
          <div
            key={img.src}
            className={`hero3-guide-card-slide ${i === index ? "hero3-guide-card-slide--active" : ""}`}
            aria-hidden={i !== index}
          >
            <Image src={img.src} alt={img.alt} fill className="hero3-guide-card-photo" sizes="174px" />
          </div>
        ))}
      </div>
      <div className="hero3-guide-card-dots" role="tablist" aria-label="Slide index">
        {SLIDE_IMAGES.map((_, i) => (
          <button
            key={i}
            type="button"
            role="tab"
            aria-selected={i === index}
            aria-label={`Slide ${i + 1}`}
            className={`hero3-guide-card-dot ${i === index ? "hero3-guide-card-dot--active" : ""}`}
            onClick={() => setIndex(i)}
          />
        ))}
      </div>
    </div>
  );
}
