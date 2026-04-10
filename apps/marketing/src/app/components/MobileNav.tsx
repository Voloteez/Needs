"use client";

import { useState } from "react";
import Link from "next/link";

interface MobileNavProps {
  currentPath?: string;
}

export default function MobileNav({ currentPath = "/" }: MobileNavProps) {
  const [isOpen, setIsOpen] = useState(false);

  const toggleMenu = () => {
    setIsOpen(!isOpen);
  };

  const closeMenu = () => {
    setIsOpen(false);
  };

  return (
    <>
      {/* Hamburger Button */}
      <button
        className={`mobile-menu-btn ${isOpen ? "active" : ""}`}
        onClick={toggleMenu}
        aria-label="Toggle menu"
        aria-expanded={isOpen}
      >
        <span className="hamburger-line"></span>
        <span className="hamburger-line"></span>
        <span className="hamburger-line"></span>
      </button>

      {/* Mobile Menu Overlay */}
      <div className={`mobile-menu-overlay ${isOpen ? "active" : ""}`} onClick={closeMenu}></div>

      {/* Mobile Menu */}
      <div className={`mobile-menu ${isOpen ? "active" : ""}`}>
        <Link
          href="/"
          className={`mobile-menu-link ${currentPath === "/" ? "active" : ""}`}
          onClick={closeMenu}
        >
          Home
        </Link>
        <Link
          href="/product"
          className={`mobile-menu-link ${currentPath === "/product" ? "active" : ""}`}
          onClick={closeMenu}
        >
          Product
        </Link>
        <Link
          href="/blog"
          className={`mobile-menu-link ${currentPath === "/blog" ? "active" : ""}`}
          onClick={closeMenu}
        >
          Blog
        </Link>
        <Link
          href="/login"
          className={`mobile-menu-link ${currentPath === "/login" ? "active" : ""}`}
          onClick={closeMenu}
        >
          Login
        </Link>
        <Link
          href="/login"
          className="mobile-menu-btn-contact"
          onClick={closeMenu}
        >
          Join Beta
        </Link>
      </div>
    </>
  );
}
