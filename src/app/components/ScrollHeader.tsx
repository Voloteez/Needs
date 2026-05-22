"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import MobileNav from "./MobileNav";

interface ScrollHeaderProps {
  currentPath?: string;
  variant?: "transparent" | "solid";
}

export default function ScrollHeader({ currentPath = "/", variant = "solid" }: ScrollHeaderProps) {
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    if (variant !== "transparent") return;

    const handleScroll = () => {
      setIsScrolled(window.scrollY > 300);
    };

    window.addEventListener("scroll", handleScroll);
    handleScroll(); // Check initial position

    return () => window.removeEventListener("scroll", handleScroll);
  }, [variant]);

  const headerClass = variant === "transparent"
    ? `landing-nav ${isScrolled ? "scrolled" : ""}`
    : "product-nav";

  return (
    <nav className={headerClass}>
      <Link href="/" className="landing-logo">
        <Image
          src="/logo.png"
          alt="Needs"
          width={32}
          height={32}
          className="logo-image"
        />
        Needs
      </Link>
      <div className="landing-nav-links">
        <Link href="/" className={`nav-link ${currentPath === "/" ? "active" : ""}`}>Home</Link>
        <Link href="/product" className={`nav-link ${currentPath === "/product" ? "active" : ""}`}>Product</Link>
        <Link href="/blog" className={`nav-link ${currentPath.startsWith("/blog") ? "active" : ""}`}>Blog</Link>
        <a href="http://localhost:5173" className="nav-btn-login">Login</a>
        <a href="http://localhost:5173" className="nav-btn">Join Beta</a>
      </div>
      <MobileNav currentPath={currentPath} />
    </nav>
  );
}
