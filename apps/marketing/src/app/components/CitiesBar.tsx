"use client";

import { motion } from "framer-motion";
import { MapPin } from "lucide-react";

const cities = [
  "Paris", "London", "Barcelona", "Amsterdam", "Rome", "Berlin",
  "Lisbon", "Vienna", "Prague", "Milan", "Nice", "Edinburgh"
];

export default function CitiesBar() {
  const repeated = [...cities, ...cities, ...cities, ...cities];
  return (
    <section className="cities-bar">
      <div className="cities-bar-head">
        <motion.span
          className="cities-bar-text"
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
        >
          Launching with hosts across Europe
        </motion.span>
        <span className="cities-bar-line" aria-hidden="true" />
      </div>

      <div className="cities-marquee">
        <div className="cities-track">
          {repeated.map((city, i) => (
            <span key={`${city}-${i}`} className="city-badge">
              <MapPin className="city-badge-icon" size={14} strokeWidth={2} aria-hidden />
              {city}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
