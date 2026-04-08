"use client";

import dynamic from "next/dynamic";

const PrismaticBurst = dynamic(() => import("./PrismaticBurst"), { ssr: false });

export default function HeroBackground() {
  return (
    <div className="hero-background">
      <PrismaticBurst
        intensity={2}
        speed={0.5}
        animationType="rotate3d"
        colors={["#ff8800", "#ff5900", "#fff3e5"]}
        distort={0}
        hoverDampness={0}
        rayCount={0}
        whiteBackground
      />
    </div>
  );
}
