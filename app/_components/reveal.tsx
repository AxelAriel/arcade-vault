"use client";

import { useEffect } from "react";

/**
 * Añade la clase `in` a cada `.reveal` de la página cuando entra en el viewport.
 * No renderiza nada; se monta una vez dentro de la pantalla que usa `.reveal`.
 */
export function RevealObserver() {
  useEffect(() => {
    const els = document.querySelectorAll<HTMLElement>(".reveal");
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("in");
            io.unobserve(e.target);
          }
        });
      },
      { threshold: 0.12 },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  return null;
}
