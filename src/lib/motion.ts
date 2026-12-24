"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

let registered = false;

export function getGsap() {
  if (typeof window !== "undefined" && !registered) {
    gsap.registerPlugin(ScrollTrigger);
    registered = true;
  }
  return { gsap, ScrollTrigger };
}

/**
 * Mouvement causal HyperFrames ("click -> flight -> impact -> recoil") :
 * fait voler la vignette du produit cliqué jusqu'au bouton Panier visible.
 */
export function flyToCart(sourceEl: HTMLElement | null | undefined, imageUrl: string) {
  if (typeof window === "undefined") return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const { gsap } = getGsap();

  // Trouver le bouton Panier réellement visible (Desktop header ou barre mobile Android)
  const candidates = Array.from(
    document.querySelectorAll<HTMLElement>("[data-cart-target]")
  );
  const target = candidates.find((el) => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  });
  if (!target) return;

  const targetRect = target.getBoundingClientRect();
  const endX = targetRect.left + targetRect.width / 2;
  const endY = targetRect.top + targetRect.height / 2;

  const srcRect = sourceEl?.getBoundingClientRect();
  const startX = srcRect
    ? srcRect.left + srcRect.width / 2
    : window.innerWidth / 2;
  const startY = srcRect
    ? srcRect.top + srcRect.height / 2
    : window.innerHeight / 2;

  const flyer = document.createElement("div");
  flyer.setAttribute("aria-hidden", "true");
  flyer.style.cssText = `
    position: fixed;
    left: ${startX - 24}px;
    top: ${startY - 24}px;
    width: 48px;
    height: 48px;
    border-radius: 14px;
    overflow: hidden;
    z-index: 95;
    pointer-events: none;
    border: 2px solid #FF6B00;
    box-shadow: 0 12px 28px rgba(8, 26, 59, 0.35);
    background: #fff;
    will-change: transform, opacity;
  `;

  const img = document.createElement("img");
  img.src = imageUrl;
  img.alt = "";
  img.style.cssText = "width:100%;height:100%;object-fit:cover;display:block;";
  flyer.appendChild(img);
  document.body.appendChild(flyer);

  const dx = endX - startX;
  const dy = endY - startY;
  const arcPeakY = Math.min(0, dy) - 46;

  const tl = gsap.timeline({
    onComplete: () => {
      flyer.remove();
      // Recoil causal sur le bouton panier à l'impact
      gsap.fromTo(
        target,
        { scale: 1 },
        {
          scale: 1.18,
          duration: 0.14,
          ease: "power2.out",
          yoyo: true,
          repeat: 1,
          clearProps: "transform",
        }
      );
    },
  });

  tl.fromTo(
    flyer,
    { scale: 0.65, opacity: 0.95 },
    {
      x: dx * 0.48,
      y: arcPeakY,
      scale: 1.08,
      rotation: dx > 0 ? 12 : -12,
      duration: 0.24,
      ease: "power3.out",
    }
  ).to(flyer, {
    x: dx,
    y: dy,
    scale: 0.26,
    rotation: 0,
    opacity: 0.25,
    duration: 0.32,
    ease: "power4.in",
  });
}
