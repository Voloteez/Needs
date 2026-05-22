"use client";

import { useEffect, useRef } from "react";

interface Particle {
  x: number;
  y: number;
  baseX: number;
  baseY: number;
  vx: number;
  vy: number;
  size: number;
  opacity: number;
  driftX: number;
  driftY: number;
  driftSpeed: number;
  driftOffset: number;
}

export default function ParticleDots() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mouseRef = useRef({ x: -9999, y: -9999 });
  const particlesRef = useRef<Particle[]>([]);
  const animFrameRef = useRef<number>(0);
  const timeRef = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const MOUSE_RADIUS = 80;
    const PUSH_FORCE = 4;
    const RETURN_SPEED = 0.03;
    const FRICTION = 0.94;
    const SPACING = 8;

    function resize() {
      if (!canvas) return;
      const dpr = window.devicePixelRatio || 1;
      canvas.width = canvas.offsetWidth * dpr;
      canvas.height = canvas.offsetHeight * dpr;
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      createParticles();
    }

    function createParticles() {
      if (!canvas) return;
      const w = canvas.offsetWidth;
      const h = canvas.offsetHeight;
      const particles: Particle[] = [];

      for (let x = SPACING / 2; x < w; x += SPACING) {
        for (let y = SPACING / 2; y < h; y += SPACING) {
          particles.push({
            x,
            y,
            baseX: x,
            baseY: y,
            vx: 0,
            vy: 0,
            size: 1 + Math.random() * 0.5,
            opacity: 0.12 + Math.random() * 0.2,
            driftX: (Math.random() - 0.5) * 2,
            driftY: (Math.random() - 0.5) * 2,
            driftSpeed: 0.3 + Math.random() * 0.7,
            driftOffset: Math.random() * Math.PI * 2,
          });
        }
      }
      particlesRef.current = particles;
    }

    function animate() {
      if (!canvas || !ctx) return;
      const w = canvas.offsetWidth;
      const h = canvas.offsetHeight;
      ctx.clearRect(0, 0, w, h);

      timeRef.current += 0.01;
      const time = timeRef.current;
      const mouse = mouseRef.current;
      const particles = particlesRef.current;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        // Ambient drift - 2/3 of dots actively moving at any time
        const activePhase = Math.sin(time * 0.5 + p.driftOffset * 3);
        const isActive = activePhase > -0.3; // ~2/3 active at any moment
        const activityStrength = isActive ? Math.max(0, (activePhase + 0.3) / 1.3) : 0;

        const drift = Math.sin(time * p.driftSpeed + p.driftOffset);
        const driftTargetX = p.baseX + p.driftX * drift * 6 * activityStrength;
        const driftTargetY = p.baseY + p.driftY * Math.cos(time * p.driftSpeed * 0.7 + p.driftOffset) * 6 * activityStrength;

        // Mouse repulsion
        const dx = p.x - mouse.x;
        const dy = p.y - mouse.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < MOUSE_RADIUS && dist > 0) {
          const force = (MOUSE_RADIUS - dist) / MOUSE_RADIUS;
          const angle = Math.atan2(dy, dx);
          p.vx += Math.cos(angle) * force * PUSH_FORCE;
          p.vy += Math.sin(angle) * force * PUSH_FORCE;
        }

        // Spring back to drifting base position
        p.vx += (driftTargetX - p.x) * RETURN_SPEED;
        p.vy += (driftTargetY - p.y) * RETURN_SPEED;

        // Friction
        p.vx *= FRICTION;
        p.vy *= FRICTION;

        // Update position
        p.x += p.vx;
        p.y += p.vy;

        // Fade based on vertical position (brighter toward bottom glow)
        const verticalFade = p.baseY / h;
        const glowBoost = verticalFade > 0.5 ? (verticalFade - 0.5) * 2 : 0;
        const finalOpacity = Math.min(p.opacity + glowBoost * 0.4, 0.6);

        // Draw particle
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${finalOpacity})`;
        ctx.fill();
      }

      animFrameRef.current = requestAnimationFrame(animate);
    }

    // Listen on window so mouse events work even over content above the canvas
    function handleMouseMove(e: MouseEvent) {
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      mouseRef.current = {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      };
    }

    function handleMouseLeave() {
      mouseRef.current = { x: -9999, y: -9999 };
    }

    resize();
    animate();

    window.addEventListener("resize", resize);
    window.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseleave", handleMouseLeave);

    return () => {
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseleave", handleMouseLeave);
      cancelAnimationFrame(animFrameRef.current);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        width: "100%",
        height: "100%",
        pointerEvents: "none",
        zIndex: 1,
      }}
    />
  );
}
