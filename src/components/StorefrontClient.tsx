"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Package,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Truck,
  Eye,
  Lock,
  MessageCircle,
  MapPin,
  SlidersHorizontal,
  Flame,
  Zap,
  ChevronLeft,
  ChevronRight,
  Store,
  Megaphone,
  Tag,
  Compass,
  Cpu,
  Footprints,
  Heart,
} from "lucide-react";
import {
  formatFcfa,
  type CampaignDTO,
  type CategoryDTO,
  type ProductDTO,
  type StoreSettingsDTO,
} from "@/lib/format";
import { useStore } from "@/context/StoreContext";
import { secureFetch } from "@/lib/csrf-client";
import { getGsap } from "@/lib/motion";
import { Navbar } from "./Navbar";
import { ProductModal } from "./ProductModal";
import { CartDrawer } from "./CartDrawer";

interface StorefrontClientProps {
  initialCategories: CategoryDTO[];
  initialProducts: ProductDTO[];
  initialCampaigns: CampaignDTO[];
  initialSettings: StoreSettingsDTO;
}

export function StorefrontClient({
  initialCategories,
  initialProducts,
  initialCampaigns,
  initialSettings,
}: StorefrontClientProps) {
  const { addToCart, showToast } = useStore();

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [sortBy, setSortBy] = useState<"featured" | "price_asc" | "price_desc">(
    "featured"
  );
  const [activeProduct, setActiveProduct] = useState<ProductDTO | null>(null);
  const [newsletterEmail, setNewsletterEmail] = useState("");
  const [newsletterSent, setNewsletterSent] = useState(false);

  const heroSlides = useMemo(() => {
    const featured = initialProducts.filter((p) => p.isFeatured);
    return featured.length > 0 ? featured : initialProducts.slice(0, 4);
  }, [initialProducts]);
  const [heroIdx, setHeroIdx] = useState(0);
  const heroSwappingRef = useRef(false);

  const rootRef = useRef<HTMLDivElement>(null);
  const heroCardBodyRef = useRef<HTMLDivElement>(null);
  const heroVisualRef = useRef<HTMLDivElement>(null);
  const panSectionRef = useRef<HTMLElement>(null);
  const panWrapRef = useRef<HTMLDivElement>(null);
  const panRailRef = useRef<HTMLDivElement>(null);
  const peakSectionRef = useRef<HTMLElement>(null);
  const catalogueGridRef = useRef<HTMLDivElement>(null);

  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  // Cut-the-Curve (HyperFrames §3) pour changer d'article vedette dans le Hero sans coupure brusque
  const switchHeroSlide = useCallback(
    (nextIdx: number, direction: 1 | -1 = 1) => {
      if (heroSlides.length <= 1) return;
      const targetIdx = (nextIdx + heroSlides.length) % heroSlides.length;
      if (targetIdx === heroIdx) return;

      const el = heroCardBodyRef.current;
      const reduced =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      if (!el || reduced || heroSwappingRef.current) {
        setHeroIdx(targetIdx);
        return;
      }

      heroSwappingRef.current = true;
      const { gsap } = getGsap();
      const travel = direction * 68;

      gsap.to(el, {
        x: -travel,
        opacity: 0.15,
        filter: "blur(8px)",
        duration: 0.22,
        ease: "power4.in",
        onComplete: () => {
          setHeroIdx(targetIdx);
          gsap.fromTo(
            el,
            { x: travel, opacity: 0.35, filter: "blur(8px)" },
            {
              x: 0,
              opacity: 1,
              filter: "blur(0px)",
              duration: 0.38,
              ease: "power4.out",
              clearProps: "filter,transform",
              onComplete: () => {
                heroSwappingRef.current = false;
              },
            }
          );
        },
      });
    },
    [heroIdx, heroSlides.length]
  );

  useEffect(() => {
    if (heroSlides.length <= 1) return;
    const timer = setInterval(() => {
      switchHeroSlide(heroIdx + 1, 1);
    }, 5000);
    return () => clearInterval(timer);
  }, [heroIdx, heroSlides.length, switchHeroSlide]);

  const currentHeroProduct = heroSlides[heroIdx] ?? initialProducts[0];
  const secondaryHeroProduct =
    heroSlides[(heroIdx + 1) % Math.max(1, heroSlides.length)] ??
    initialProducts[1];

  const handleHeroMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!heroVisualRef.current) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const rect = heroVisualRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width - 0.5) * 4;
    const y = ((e.clientY - rect.top) / rect.height - 0.5) * -4;
    setTilt({ x, y });
  };

  // Moteur GSAP + ScrollTrigger (Scroll-Craft + HyperFrames)
  useEffect(() => {
    const { gsap, ScrollTrigger } = getGsap();
    const mm = gsap.matchMedia();

    const ctx = gsap.context(() => {
      mm.add(
        {
          desktop: "(min-width: 768px) and (prefers-reduced-motion: no-preference)",
          mobile: "(max-width: 767px) and (prefers-reduced-motion: no-preference)",
        },
        (context) => {
          const isDesktop = Boolean(context.conditions?.desktop);

          // 0. Barre de progression cinématique tout en haut (supprimée)
          const bar = document.getElementById("sc-scroll-progress");
          if (bar) {
            // Pas de barre active
          }

          // 1. Waterfall Entry sur le Hero (HyperFrames §6 : cascades par poids typographique)
          const introTl = gsap.timeline({ defaults: { clearProps: "transform" } });
          introTl
            .from(".hero-wf-pill", {
              y: 26,
              opacity: 0,
              duration: 0.36,
              ease: "power4.out",
            })
            .from(
              ".hero-wf-word",
              {
                y: 52,
                opacity: 0,
                duration: 0.44,
                stagger: 0.055,
                ease: "power4.out",
              },
              "-=0.22"
            )
            .from(
              ".hero-wf-sub",
              {
                y: 24,
                opacity: 0,
                duration: 0.38,
                stagger: 0.06,
                ease: "power4.out",
              },
              "-=0.25"
            )
            .from(
              ".hero-wf-stage",
              {
                scale: 1.07,
                y: 36,
                opacity: 0,
                duration: 0.56,
                ease: "expo.out",
              },
              "-=0.38"
            );

          // 2. Hero Multi-Planes Parallax (scroll-craft hero-depth.md)
          if (heroVisualRef.current) {
            gsap.to(".hero-plane-bg", {
              y: isDesktop ? 26 : 10,
              scale: 1.04,
              ease: "none",
              scrollTrigger: {
                trigger: heroVisualRef.current,
                start: "top top",
                end: "bottom top",
                scrub: 0.5,
              },
            });
            gsap.to(".hero-plane-copy", {
              y: isDesktop ? -14 : -5,
              ease: "none",
              scrollTrigger: {
                trigger: heroVisualRef.current,
                start: "top top",
                end: "bottom top",
                scrub: 0.5,
              },
            });
            gsap.to(".hero-plane-stage", {
              y: isDesktop ? -24 : -8,
              ease: "none",
              scrollTrigger: {
                trigger: heroVisualRef.current,
                start: "top top",
                end: "bottom top",
                scrub: 0.5,
              },
            });
          }

          // 3. Révélation séquencée des cartes Confiance & Promos (sans jamais laisser opacity: 0 bloqué au saut de scroll)
          gsap.utils.toArray<HTMLElement>(".sc-stagger-group").forEach((group) => {
            const items = group.querySelectorAll<HTMLElement>(".sc-stagger-item");
            if (items.length === 0) return;

            let played = false;
            const playStagger = () => {
              if (played) return;
              played = true;
              gsap.fromTo(
                items,
                { y: 26, scale: 0.96, opacity: 0.15 },
                {
                  y: 0,
                  scale: 1,
                  opacity: 1,
                  duration: 0.55,
                  stagger: 0.075,
                  ease: "power4.out",
                  clearProps: "transform,opacity",
                }
              );
            };

            ScrollTrigger.create({
              trigger: group,
              start: "top 92%",
              onEnter: playStagger,
              onEnterBack: playStagger,
            });

            if (group.getBoundingClientRect().top <= window.innerHeight * 0.95) {
              playStagger();
            }
          });

          // 4. Acte PAN (scroll-craft §3 : défilement latéral au scroll sur Desktop si débordement réel)
          if (
            isDesktop &&
            panSectionRef.current &&
            panWrapRef.current &&
            panRailRef.current
          ) {
            const rail = panRailRef.current;
            const wrap = panWrapRef.current;
            const getOverflow = () => Math.max(0, rail.scrollWidth - wrap.clientWidth);

            if (getOverflow() > 24) {
              gsap.to(rail, {
                x: () => -getOverflow(),
                ease: "none",
                scrollTrigger: {
                  trigger: panSectionRef.current,
                  start: "top 92px",
                  end: () => `+=${Math.max(360, getOverflow() + 140)}`,
                  pin: true,
                  scrub: 0.65,
                  invalidateOnRefresh: true,
                },
              });

              gsap.to(rail.querySelectorAll(".pan-card-img"), {
                x: -18,
                scale: 1.07,
                ease: "none",
                scrollTrigger: {
                  trigger: panSectionRef.current,
                  start: "top 92px",
                  end: () => `+=${Math.max(360, getOverflow() + 140)}`,
                  scrub: 0.65,
                },
              });
            }
          }

          // 5. Acte PEAK (scroll-craft feel.md §2 : moment fort Chine -> Hounsa + FedaPay)
          if (peakSectionRef.current) {
            const peakEl = peakSectionRef.current;
            if (isDesktop) {
              const peakTl = gsap.timeline({
                scrollTrigger: {
                  trigger: peakEl,
                  start: "top 84px",
                  end: "+=115%",
                  pin: true,
                  scrub: 0.75,
                },
              });

              // Inverse Zoom-Through sur la scène visuelle + transition Cut-the-Curve Beat 1 -> Beat 2
              peakTl
                .fromTo(
                  ".peak-backdrop",
                  { scale: 1.18, opacity: 0.72 },
                  { scale: 1, opacity: 1, ease: "none", duration: 1 },
                  0
                )
                .to(
                  ".peak-beat-1",
                  { x: -70, opacity: 0, filter: "blur(6px)", duration: 0.35, ease: "power3.in" },
                  0.32
                )
                .fromTo(
                  ".peak-beat-2",
                  { x: 70, opacity: 0, filter: "blur(6px)" },
                  { x: 0, opacity: 1, filter: "blur(0px)", duration: 0.42, ease: "power4.out" },
                  0.52
                )
                .fromTo(
                  ".peak-route-fill",
                  { scaleX: 0.12 },
                  { scaleX: 1, ease: "none", duration: 0.9 },
                  0.05
                );
            } else {
              gsap.from(".peak-backdrop", {
                scale: 1.1,
                opacity: 0.6,
                duration: 0.7,
                ease: "power3.out",
                scrollTrigger: {
                  trigger: peakEl,
                  start: "top 85%",
                  once: true,
                },
              });
            }
          }
        }
      );

      ScrollTrigger.refresh();
    }, rootRef);

    return () => {
      mm.revert();
      ctx.revert();
    };
  }, []);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = initialProducts.filter((p) => {
      if (selectedCategory !== "all" && p.categorySlug !== selectedCategory) {
        return false;
      }
      if (q) {
        return (
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.categoryName.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q)
        );
      }
      return true;
    });

    const sorted = [...list];
    if (sortBy === "price_asc") {
      sorted.sort((a, b) => a.retailPrice - b.retailPrice);
    } else if (sortBy === "price_desc") {
      sorted.sort((a, b) => b.retailPrice - a.retailPrice);
    }
    return sorted;
  }, [initialProducts, selectedCategory, searchQuery, sortBy]);

  const activeCategory =
    selectedCategory === "all"
      ? null
      : (initialCategories.find((c) => c.slug === selectedCategory) ?? null);

  // Waterfall cascade sur les cartes catalogue lors d'un filtre/tri (HyperFrames §6)
  useEffect(() => {
    if (!catalogueGridRef.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const cards = catalogueGridRef.current.querySelectorAll(".prod-card");
    if (cards.length === 0) return;

    const { gsap } = getGsap();
    const tween = gsap.fromTo(
      cards,
      { y: 24, opacity: 0.25, scale: 0.97 },
      {
        y: 0,
        opacity: 1,
        scale: 1,
        duration: 0.36,
        stagger: 0.032,
        ease: "power4.out",
        clearProps: "transform,opacity",
      }
    );
    return () => {
      tween.kill();
    };
  }, [selectedCategory, sortBy, filteredProducts.length]);

  const marqueeCampaigns = initialCampaigns.filter((c) => c.placement === "MARQUEE");
  const promoStrips = initialCampaigns.filter((c) => c.placement === "PROMO_STRIP");

  const combinedAnnouncement =
    marqueeCampaigns.length > 0
      ? `${initialSettings.announcementText}  •  ${marqueeCampaigns
          .map((c) => `${c.title} : ${c.message}`)
          .join("  •  ")}`
      : initialSettings.announcementText;

  const handleCategoryPick = (slug: string) => {
    setSelectedCategory(slug);
    const target = document.getElementById("catalogue");
    target?.scrollIntoView({ behavior: "smooth" });
  };

  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await secureFetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: newsletterEmail }),
      });
      if (res.ok) {
        setNewsletterSent(true);
        setNewsletterEmail("");
        showToast("Vous recevrez nos prochains arrivages Chine !", "success");
      } else {
        const d = await res.json();
        showToast(d.error ?? "E-mail invalide", "error");
      }
    } catch {
      showToast("Erreur réseau", "error");
    }
  };

  return (
    <div ref={rootRef} className="min-h-screen flex flex-col bg-[#F4F6FA]">
      <Navbar
        storeName={initialSettings.storeName}
        storeLogo={initialSettings.storeLogo}
        announcementText={combinedAnnouncement}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onResetCategory={() => {
          setSelectedCategory("all");
          setSearchQuery("");
        }}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 pt-5 sm:pt-7 pb-16 space-y-12 sm:space-y-16">
        {/* ACTE 1 : HERO DIMENSIONNEL MULTI-PLANS (Scroll-Craft Hero Depth + Waterfall Entry) */}
        <section
          ref={heroVisualRef}
          onMouseMove={handleHeroMouseMove}
          onMouseLeave={() => setTilt({ x: 0, y: 0 })}
          className="relative overflow-hidden rounded-[28px] sm:rounded-[34px] bg-gradient-to-br from-[#051129] via-[#0F2C6B] to-[#1D4ED8] text-white shadow-2xl shadow-blue-950/25 p-5 sm:p-9 lg:p-11"
        >
          {/* Plan arrière indépendant (parallaxe lente au scroll) */}
          <div className="hero-plane-bg pointer-events-none absolute inset-0">
            <div className="absolute inset-0 hero-grid-pattern opacity-70" />
            <div className="absolute -top-24 -right-16 w-96 h-96 rounded-full bg-[#FF6B00]/30 blur-3xl" />
            <div className="absolute -bottom-28 -left-20 w-80 h-80 rounded-full bg-sky-400/20 blur-3xl" />
          </div>

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Plan médian : typographie en cascade */}
            <div className="hero-plane-copy lg:col-span-6 space-y-5">
              <div className="hero-wf-pill inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-xs font-bold text-white whitespace-nowrap">
                <span className="w-2.5 h-2.5 rounded-full bg-[#FF6B00] shrink-0" />
                <span>{initialSettings.storeName} • Hounsa, Porto-Novo</span>
              </div>

              <h1 className="font-display text-3xl sm:text-4xl lg:text-[48px] font-extrabold leading-[1.08] tracking-tight">
                <span className="hero-wf-word inline-block">Commandez</span>{" "}
                <span className="hero-wf-word inline-block">chez</span>{" "}
                <span className="hero-wf-word inline-block">vous,</span>{" "}
                <span className="hero-wf-word inline-block text-[#FF7A1A]">
                  évitez la file
                </span>{" "}
                <span className="hero-wf-word inline-block">ou</span>{" "}
                <span className="hero-wf-word inline-block">faites-vous</span>{" "}
                <span className="hero-wf-word inline-block">livrer.</span>
              </h1>

              <p className="hero-wf-sub text-sm sm:text-base text-blue-100/90 leading-relaxed max-w-xl">
                {initialSettings.slogan} Payez par FedaPay (MTN MoMo, Moov Money,
                Celtiis ou Carte) et récupérez sans attente à Hounsa ou recevez
                chez vous par livreur.
              </p>

              <div className="hero-wf-sub flex flex-wrap gap-2">
                {initialCategories.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => handleCategoryPick(c.slug)}
                    className="px-3 py-1.5 rounded-full bg-white/10 hover:bg-[#FF6B00] border border-white/20 hover:border-[#FF6B00] text-xs font-semibold text-white transition-all cursor-pointer"
                  >
                    {c.name}
                  </button>
                ))}
              </div>

              <div className="hero-wf-sub flex flex-wrap items-center gap-3 pt-1">
                <a
                  href="#catalogue"
                  className="btn-shimmer inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-[#FF6B00] hover:bg-[#EA580C] text-white font-extrabold text-sm shadow-xl shadow-orange-600/35 transition-all hover:-translate-y-0.5"
                >
                  <Flame className="w-4 h-4" />
                  <span>Explorer les articles</span>
                  <ArrowRight className="w-4 h-4" />
                </a>

                <Link
                  href="/compte"
                  className="inline-flex items-center gap-2 px-5 py-3.5 rounded-full bg-white/12 hover:bg-white/20 text-white font-bold text-sm border border-white/25 backdrop-blur-md transition-all"
                >
                  <ShieldCheck className="w-4 h-4 text-emerald-300" />
                  <span>Suivre mes commandes</span>
                </Link>
              </div>

              <div className="hero-wf-sub grid grid-cols-3 gap-3 pt-2 border-t border-white/15 max-w-md">
                <div>
                  <div className="font-display text-lg sm:text-xl font-extrabold text-[#FF8C38]">
                    0 FCFA
                  </div>
                  <div className="text-[11px] text-blue-100/80">Retrait à Hounsa</div>
                </div>
                <div>
                  <div className="font-display text-lg sm:text-xl font-extrabold text-white">
                    {formatFcfa(initialSettings.cotonouDeliveryFee)}
                  </div>
                  <div className="text-[11px] text-blue-100/80">Livreur Porto-Novo</div>
                </div>
                <div>
                  <div className="font-display text-lg sm:text-xl font-extrabold text-emerald-300">
                    {formatFcfa(initialSettings.otherCitiesDeliveryFee)}
                  </div>
                  <div className="text-[11px] text-blue-100/80">Cotonou et ailleurs</div>
                </div>
              </div>
            </div>

            {/* Plan avant dimensionnel : scène produit 3D multi-cartes avec Cut-the-Curve */}
            {currentHeroProduct && (
              <div className="hero-plane-stage hero-wf-stage lg:col-span-6 flex flex-col items-center">
                <div
                  style={{
                    transform: `perspective(950px) rotateY(${tilt.x}deg) rotateX(${tilt.y}deg)`,
                    transition: "transform 0.16s ease-out",
                  }}
                  className="relative w-full max-w-md"
                >
                  {/* Carte secondaire arrière-plan donnant du volume */}
                  {secondaryHeroProduct && (
                    <div
                      aria-hidden="true"
                      className="hidden sm:block absolute -left-5 top-6 bottom-6 w-full rounded-[28px] bg-white/12 border border-white/20 backdrop-blur-sm -rotate-3 pointer-events-none"
                    />
                  )}

                  <div className="relative bg-white text-slate-900 rounded-[28px] p-4 shadow-2xl border border-white/50 space-y-3.5 overflow-hidden">
                    <div ref={heroCardBodyRef} className="space-y-3.5 sc-will-change">
                      <div
                        onClick={() => setActiveProduct(currentHeroProduct)}
                        className="relative aspect-[16/10] rounded-2xl overflow-hidden bg-[#F4F6FA] cursor-pointer group"
                      >
                        <img
                          src={currentHeroProduct.imageUrl}
                          alt={currentHeroProduct.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                        <span className="absolute top-3 left-3 inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#FF6B00] text-white text-[11px] font-extrabold shadow-md">
                          <Zap className="w-3 h-3" />
                          {currentHeroProduct.badge || "Arrivage"}
                        </span>
                        <span className="absolute bottom-3 right-3 px-3 py-1 rounded-full bg-[#081A3B]/85 backdrop-blur-md text-white text-[11px] font-bold">
                          {currentHeroProduct.categoryName}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-3 px-1">
                        <div className="min-w-0">
                          <h2
                            onClick={() => setActiveProduct(currentHeroProduct)}
                            className="font-display font-extrabold text-sm sm:text-base text-[#0B2447] truncate cursor-pointer hover:text-[#FF6B00] transition"
                          >
                            {currentHeroProduct.name}
                          </h2>
                          <div className="text-lg font-extrabold text-[#FF6B00]">
                            {formatFcfa(currentHeroProduct.retailPrice)}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={(e) =>
                            addToCart(currentHeroProduct, 1, undefined, e.currentTarget)
                          }
                          className="btn-shimmer shrink-0 px-4 py-2.5 rounded-2xl bg-[#0F2C6B] hover:bg-[#FF6B00] text-white text-xs font-bold flex items-center gap-1.5 transition cursor-pointer shadow-md active:scale-95"
                        >
                          <ShoppingBag className="w-3.5 h-3.5" />
                          <span>Ajouter</span>
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                      <div className="flex items-center gap-1.5">
                        {heroSlides.map((slide, idx) => (
                          <button
                            key={slide.id}
                            type="button"
                            aria-label={`Afficher ${slide.name}`}
                            onClick={() =>
                              switchHeroSlide(idx, idx > heroIdx ? 1 : -1)
                            }
                            className={`h-2 rounded-full transition-all cursor-pointer ${
                              heroIdx === idx
                                ? "w-7 bg-[#FF6B00]"
                                : "w-2 bg-slate-300 hover:bg-slate-400"
                            }`}
                          />
                        ))}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          aria-label="Produit précédent"
                          onClick={() => switchHeroSlide(heroIdx - 1, -1)}
                          className="w-8 h-8 rounded-full bg-[#F4F6FA] hover:bg-slate-200 flex items-center justify-center text-[#0B2447] cursor-pointer"
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          aria-label="Produit suivant"
                          onClick={() => switchHeroSlide(heroIdx + 1, 1)}
                          className="w-8 h-8 rounded-full bg-[#F4F6FA] hover:bg-slate-200 flex items-center justify-center text-[#0B2447] cursor-pointer"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>

                </div>
              </div>
            )}
          </div>
        </section>

{/* ACTE 1bis : NOS PÔLES DE SERVICES — plusieurs activités sous un même comptoir */}
        <section className="sc-stagger-group">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#FF6B00]">
                <Compass className="w-3.5 h-3.5" />
                Nos pôles de services
              </span>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0B2447] mt-1">
                Six activités, un seul comptoir à Hounsa
              </h2>
              <p className="text-sm text-slate-500 mt-1.5 max-w-2xl leading-relaxed">
                Nous ne sommes pas un catalogue monodomaine : import direct, électroménager,
                maroquinerie, chaussures, beauté et high-tech sont gérés par une même
                équipe, avec un même engagement de sécurité et de délai.
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleCategoryPick("all")}
              className="text-xs font-bold text-[#0F2C6B] hover:text-[#FF6B00] self-start sm:self-auto cursor-pointer transition"
            >
              Voir tout le catalogue →
            </button>
          </div>

          <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
            {[
              {
                icon: Package,
                title: "Import Direct Chine",
                desc: "Arrivages sélectionnés chaque semaine, stock réel affiché avant commande.",
                href: "high-tech-gadgets",
                tone: "bg-[#0F2C6B] text-white",
              },
              {
                icon: Zap,
                title: "Électroménager & Cuisine",
                desc: "Air fryers, blenders pro, bouilloires et appareils de cuisine.",
                href: "electromenager",
                tone: "bg-[#FF6B00] text-white",
              },
              {
                icon: ShoppingBag,
                title: "Sacs & Maroquinerie",
                desc: "Cabas structurés, pochettes et sacs business en cuir vegan.",
                href: "sacs-maroquinerie",
                tone: "bg-[#1D4ED8] text-white",
              },
              {
                icon: Footprints,
                title: "Chaussures & Sneakers",
                desc: "Baskets lifestyle, mocassins et sandales en arrivage direct.",
                href: "chaussures-sneakers",
                tone: "bg-[#0B2447] text-white",
              },
              {
                icon: Heart,
                title: "Beauté & Soins",
                desc: "Sérums visage, coffrets soin peau, accessoires beauté et parfums.",
                href: "beaute-soins",
                tone: "bg-[#0F2C6B] text-white",
              },
              {
                icon: Cpu,
                title: "High-Tech & Gadgets",
                desc: "Écouteurs ANC, montres connectées et accessoires malins.",
                href: "high-tech-gadgets",
                tone: "bg-[#FF6B00] text-white",
              },
            ].map((service) => (
              <button
                key={service.title}
                type="button"
                onClick={() => handleCategoryPick(service.href)}
                className="group text-left bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-5 border border-slate-200/80 shadow-xs hover:shadow-lg hover:-translate-y-0.5 transition-all cursor-pointer"
              >
                <div
                  className={`w-10 h-10 rounded-xl ${service.tone} flex items-center justify-center mb-3 group-hover:scale-105 transition-transform`}
                >
                  <service.icon className="w-5 h-5" />
                </div>
                <h3 className="font-display font-bold text-sm text-[#0B2447]">
                  {service.title}
                </h3>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                  {service.desc}
                </p>
                <span className="mt-2.5 inline-flex items-center gap-1 text-[11px] font-extrabold text-[#FF6B00] group-hover:gap-1.5 transition-all">
                  Voir le rayon <ArrowRight className="w-3 h-3" />
                </span>
              </button>
            ))}
          </div>
        </section>

        {/* ACTE 2 : ANNONCES & CAMPAGNES MARKETING + PILIERS CONFIANCE (Staged Reveals) */}
        {promoStrips.length > 0 && (
          <section className="sc-stagger-group space-y-3">
            {promoStrips.map((camp) => (
              <div
                key={camp.id}
                className="sc-stagger-item rounded-3xl bg-gradient-to-r from-[#FF6B00] via-[#F97316] to-[#EA580C] text-white p-4 sm:p-5 shadow-lg shadow-orange-600/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-start sm:items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-white/20 flex items-center justify-center shrink-0">
                    <Megaphone className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-[#081A3B] text-white text-[10px] font-extrabold uppercase">
                        {camp.badgeText}
                      </span>
                      <h3 className="font-display font-extrabold text-sm sm:text-base">
                        {camp.title}
                      </h3>
                    </div>
                    <p className="text-xs text-orange-50 mt-0.5">{camp.message}</p>
                  </div>
                </div>

                {camp.promoCode && (
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(camp.promoCode);
                      showToast(
                        `Code promo ${camp.promoCode} (-${camp.discountPercent}%) copié !`,
                        "info"
                      );
                    }}
                    className="self-start sm:self-center inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-white text-[#0B2447] font-mono font-extrabold text-xs shadow-sm hover:scale-105 transition cursor-pointer shrink-0"
                  >
                    <Tag className="w-3.5 h-3.5 text-[#FF6B00]" />
                    <span>
                      {camp.promoCode} (-{camp.discountPercent}%)
                    </span>
                  </button>
                )}
              </div>
            ))}
          </section>
        )}

        <section className="sc-stagger-group grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {[
            {
              icon: Store,
              title: "Retrait Sans Attente (0 F)",
              desc: "Commandez chez vous et retirez directement à Hounsa sans faire la queue.",
              accent: "bg-emerald-50 text-emerald-700",
            },
            {
              icon: Truck,
              title: "Livraison par Livreur",
              desc: "Chez vous ou au bureau à Porto-Novo, Cotonou et partout au Bénin.",
              accent: "bg-orange-50 text-[#FF6B00]",
            },
            {
              icon: ShieldCheck,
              title: "Paiement 100% FedaPay",
              desc: "MTN MoMo, Moov Money, Celtiis & Carte vérifiés automatiquement par FedaPay.",
              accent: "bg-blue-50 text-[#0F2C6B]",
            },
            {
              icon: Package,
              title: "Import Direct Chine",
              desc: "Arrivages choisis chaque semaine, stock affiché avant la commande.",
              accent: "bg-blue-50 text-[#1D4ED8]",
            },
          ].map((item) => (
            <div
              key={item.title}
              className="sc-stagger-item bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-5 border border-slate-200/80 shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all"
            >
              <div
                className={`w-10 h-10 rounded-xl ${item.accent} flex items-center justify-center mb-3`}
              >
                <item.icon className="w-5 h-5" />
              </div>
              <h3 className="font-display font-bold text-sm text-[#0B2447]">
                {item.title}
              </h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                {item.desc}
              </p>
            </div>
          ))}
        </section>

        {/* ACTE 3 : RAYONS PANORAMIQUES AU SCROLL (Scroll-Craft Pan Device) */}
        <section ref={panSectionRef} className="space-y-5 py-2">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#FF6B00]">
                <Compass className="w-3.5 h-3.5" />
                Nos rayons {initialSettings.storeName}
              </span>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0B2447] mt-1">
                Cinq rayons, un comptoir à Hounsa
              </h2>
            </div>
            <button
              type="button"
              onClick={() => handleCategoryPick("all")}
              className="text-xs font-bold text-[#0F2C6B] hover:text-[#FF6B00] self-start sm:self-auto cursor-pointer transition"
            >
              Tout voir →
            </button>
          </div>

          <div
            ref={panWrapRef}
            className="overflow-x-auto md:overflow-hidden no-scrollbar pb-2"
          >
            <div ref={panRailRef} className="flex gap-4 w-max pr-4">
              {initialCategories.map((cat) => {
                const isActive = selectedCategory === cat.slug;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => handleCategoryPick(cat.slug)}
                    className={`group relative text-left w-[240px] sm:w-[270px] h-[340px] shrink-0 rounded-[28px] overflow-hidden cursor-pointer shadow-md hover:shadow-2xl hover:-translate-y-1 transition-all duration-300 border-2 ${
                      isActive
                        ? "border-[#FF6B00]"
                        : "border-transparent hover:border-white"
                    }`}
                  >
                    {cat.imageUrl ? (
                      <img
                        src={cat.imageUrl}
                        alt=""
                        className="pan-card-img absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    ) : (
                      <div className="absolute inset-0 bg-[#0F2C6B]" />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-[#051129] via-[#051129]/55 to-[#051129]/10" />
                    <div className="absolute inset-x-0 bottom-0 p-5 space-y-2 text-white">
                      <span className="inline-block text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-white/15 border border-white/20">
                        {`${cat.productCount ?? 0} article${(cat.productCount ?? 0) > 1 ? "s" : ""}`}
                      </span>
                      <h3 className="font-display font-extrabold text-xl leading-tight">
                        {cat.name}
                      </h3>
                      <p className="text-xs text-blue-100/90 line-clamp-2">
                        {cat.description || "Découvrez nos derniers arrivages."}
                      </p>
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-[#FF8C38] pt-1 group-hover:translate-x-1 transition-transform">
                        {isActive ? "Rayon ouvert" : "Voir le rayon"}{" "}
                        <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* ACTE 4 : PEAK EMOTIONAL CLIMAX (Inverse Zoom-Through & Cut-the-Curve Chine -> Hounsa) */}
        <section
          ref={peakSectionRef}
          className="relative overflow-hidden rounded-[30px] bg-[#061430] text-white shadow-2xl shadow-blue-950/25 min-h-[380px] sm:min-h-[430px] flex items-center"
        >
          <img
            src="/images/hero-import.jpg"
            alt="Arrivage BIDOSSESSI Chine Porto-Novo"
            className="peak-backdrop absolute inset-0 w-full h-full object-cover opacity-35"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#051129]/95 via-[#0F2C6B]/85 to-[#061430]/75" />

          <div className="relative z-10 w-full p-6 sm:p-10 lg:p-14 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-8 relative min-h-[190px] flex items-center">
              {/* Beat 1 */}
              <div className="peak-beat-1 space-y-3">
                <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FF6B00] text-white text-[11px] font-extrabold uppercase tracking-wider">
                  Import Direct Chine • Porto-Novo
                </span>
                <h2 className="font-display text-2xl sm:text-4xl font-extrabold leading-tight">
                  Des arrivages sélectionnés chaque semaine, prêts au comptoir de Hounsa.
                </h2>
                <p className="text-sm text-blue-100/90 max-w-xl">
                  Fini les files d&apos;attente devant la boutique : bloquez votre article
                  en stock temps réel depuis votre téléphone.
                </p>
              </div>

              {/* Beat 2 (apparaît en fondu cinétique sur Desktop au scroll) */}
              <div className="peak-beat-2 hidden md:flex absolute inset-0 flex-col justify-center space-y-3 opacity-0">
                <span className="inline-flex items-center gap-2 w-fit px-3 py-1 rounded-full bg-emerald-500 text-white text-[11px] font-extrabold uppercase tracking-wider">
                  Paiement FedaPay + Retrait Express
                </span>
                <h2 className="font-display text-2xl sm:text-4xl font-extrabold leading-tight">
                  Payez sur MoMo via FedaPay et recevez votre code{" "}
                  <span className="text-[#FF8C38]">RET-XXXX</span> à l&apos;instant.
                </h2>
                <p className="text-sm text-blue-100/90 max-w-xl">
                  Présentez votre code à Hounsa sans attente ou laissez notre livreur
                  déposer votre colis chez vous.
                </p>
              </div>
            </div>

            <div className="lg:col-span-4 flex flex-col gap-4 bg-white/10 backdrop-blur-md border border-white/20 rounded-3xl p-5">
              <div className="flex items-center justify-between text-xs font-bold text-blue-100">
                <span>Chine</span>
                <span>Porto-Novo • Hounsa</span>
              </div>
              <div className="h-2 rounded-full bg-white/15 overflow-hidden">
                <div className="peak-route-fill h-full w-full origin-left bg-gradient-to-r from-[#FF6B00] to-emerald-400 rounded-full" />
              </div>
              <a
                href="#catalogue"
                className="btn-shimmer w-full py-3 rounded-2xl bg-[#FF6B00] hover:bg-[#EA580C] text-white text-xs font-extrabold flex items-center justify-center gap-2 transition shadow-lg"
              >
                <span>Choisir mes articles maintenant</span>
                <ArrowRight className="w-4 h-4" />
              </a>
            </div>
          </div>
        </section>

        {/* ACTE 5 : CATALOGUE INTERACTIF (Waterfall cascade au filtre + Vol vers le panier) */}
        <section id="catalogue" className="space-y-6 scroll-mt-24">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white rounded-3xl p-4 sm:p-5 border border-slate-200/80 shadow-xs">
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 lg:pb-0">
              <button
                type="button"
                onClick={() => setSelectedCategory("all")}
                className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                  selectedCategory === "all"
                    ? "bg-[#0F2C6B] text-white shadow-md"
                    : "bg-[#F4F6FA] text-slate-700 hover:bg-slate-200"
                }`}
              >
                Tout ({initialProducts.length})
              </button>
              {initialCategories.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedCategory(c.slug)}
                  className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                    selectedCategory === c.slug
                      ? "bg-[#FF6B00] text-white shadow-md shadow-orange-600/20"
                      : "bg-[#F4F6FA] text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  {c.name}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-end gap-2 text-xs text-slate-600 shrink-0">
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#FF6B00]" />
              <select
                aria-label="Trier les articles"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                className="bg-[#F4F6FA] rounded-full px-3.5 py-2 text-xs font-bold text-[#0B2447] focus:outline-none cursor-pointer border border-slate-200"
              >
                <option value="featured">En vedette</option>
                <option value="price_asc">Prix croissant</option>
                <option value="price_desc">Prix décroissant</option>
              </select>
            </div>
          </div>

          {activeCategory && (
            <div className="relative overflow-hidden rounded-[28px] min-h-[160px] border border-slate-200 shadow-sm">
              {activeCategory.imageUrl && (
                <img
                  src={activeCategory.imageUrl}
                  alt=""
                  className="absolute inset-0 w-full h-full object-cover"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-r from-[#051129]/92 via-[#0F2C6B]/80 to-[#0F2C6B]/35" />
              <div className="relative z-10 p-6 sm:p-8 max-w-xl text-white space-y-2">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#FF8C38]">
                  Rayon en cours
                </span>
                <h3 className="font-display text-2xl font-extrabold">
                  {activeCategory.name}
                </h3>
                <p className="text-sm text-blue-100">
                  {activeCategory.description || "Découvrez nos derniers arrivages."}
                </p>
              </div>
            </div>
          )}

          <p className="text-sm font-semibold text-slate-500 -mt-2">
            {`${filteredProducts.length} article${filteredProducts.length > 1 ? "s" : ""}${
              searchQuery.trim()
                ? ` pour « ${searchQuery.trim()} »`
                : activeCategory
                  ? ` dans ${activeCategory.name}`
                  : " en boutique"
            }`}
          </p>

          {filteredProducts.length === 0 ? (
            <div className="bg-white rounded-3xl p-12 text-center border border-slate-200 space-y-3">
              <p className="font-display font-bold text-lg text-[#0B2447]">
                Aucun article ne correspond à votre recherche
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory("all");
                  setSearchQuery("");
                }}
                className="px-5 py-2.5 rounded-full bg-[#FF6B00] text-white text-xs font-bold cursor-pointer"
              >
                Tout afficher
              </button>
            </div>
          ) : (
            <div
              ref={catalogueGridRef}
              className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5"
            >
              {filteredProducts.map((product) => (
                <article
                  key={product.id}
                  className="prod-card group bg-white rounded-3xl border border-slate-200/80 shadow-xs hover:shadow-xl hover:border-[#0F2C6B]/40 transition-all duration-300 flex flex-col overflow-hidden"
                >
                  <div
                    onClick={() => setActiveProduct(product)}
                    className="relative aspect-square bg-[#F4F6FA] overflow-hidden cursor-pointer"
                  >
                    <img
                      src={product.imageUrl}
                      alt={product.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    {product.badge && (
                      <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-[#FF6B00] text-white text-[10px] sm:text-[11px] font-extrabold shadow-sm">
                        {product.badge}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveProduct(product);
                      }}
                      className="hidden sm:flex absolute bottom-3 right-3 w-9 h-9 rounded-full bg-white/95 text-[#0B2447] items-center justify-center shadow-md opacity-0 group-hover:opacity-100 translate-y-2 group-hover:translate-y-0 transition-all cursor-pointer"
                      aria-label={`Voir ${product.name}`}
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="p-3.5 sm:p-4 flex-1 flex flex-col justify-between gap-3">
                    <div
                      onClick={() => setActiveProduct(product)}
                      className="cursor-pointer space-y-1"
                    >
                      <div className="flex items-center justify-between gap-1 text-[10px] sm:text-[11px] font-bold text-[#0F2C6B]">
                        <span className="truncate">{product.categoryName}</span>
                        <span className="text-slate-400 shrink-0 font-semibold">
                          Stock {product.stock}
                        </span>
                      </div>
                      <h3 className="font-display font-bold text-xs sm:text-sm text-[#0B2447] line-clamp-2 group-hover:text-[#FF6B00] transition-colors">
                        {product.name}
                      </h3>
                    </div>

                    <div className="space-y-2.5">
                      <div className="rounded-2xl bg-[#F4F6FA] px-3 py-2 border border-slate-100">
                        <div className="text-[10px] font-semibold text-slate-500">
                          Prix
                        </div>
                        <div className="text-sm sm:text-base font-extrabold text-[#FF6B00]">
                          {formatFcfa(product.retailPrice)}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 sm:gap-2">
                        <button
                          type="button"
                          disabled={product.stock <= 0}
                          onClick={(e) =>
                            addToCart(product, 1, undefined, e.currentTarget)
                          }
                          className="btn-shimmer flex-1 py-2.5 px-2.5 sm:px-3 rounded-2xl bg-[#0F2C6B] hover:bg-[#FF6B00] text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm transition active:scale-95 disabled:opacity-50 cursor-pointer"
                        >
                          <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
                          <span>{product.stock <= 0 ? "Épuisé" : "Ajouter"}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveProduct(product)}
                          className="px-3 py-2.5 rounded-2xl bg-[#F4F6FA] hover:bg-slate-200 text-[#0B2447] text-xs font-bold transition cursor-pointer"
                        >
                          Voir
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* BANNIÈRE ARRIVAGES */}
        <section className="rounded-[30px] bg-gradient-to-r from-[#081A3B] via-[#0F2C6B] to-[#1D4ED8] text-white p-6 sm:p-10 shadow-xl shadow-blue-950/15">
          <div className="max-w-2xl mx-auto text-center space-y-4">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-xs font-bold">
              <Sparkles className="w-3.5 h-3.5 text-[#FF8C38]" />
              Alertes Nouveaux Arrivages {initialSettings.storeName}
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold">
              Soyez informé des nouveaux arrivages Chine avant rupture
            </h2>
            <p className="text-xs sm:text-sm text-blue-100">
              Recevez nos nouveautés disponibles à Porto-Novo (Hounsa) directement par
              e-mail.
            </p>

            {newsletterSent ? (
              <div className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-emerald-500 text-white text-sm font-bold">
                <CheckCircle2 className="w-4 h-4" />
                Inscription confirmée !
              </div>
            ) : (
              <form
                onSubmit={handleNewsletterSubmit}
                className="flex flex-col sm:flex-row gap-2.5 max-w-md mx-auto pt-2"
              >
                <input
                  type="email"
                  required
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  placeholder="votre@email.com"
                  className="flex-1 px-4 py-3 rounded-full bg-white text-slate-900 text-sm placeholder:text-slate-400 focus:outline-none"
                />
                <button
                  type="submit"
                  className="btn-shimmer px-6 py-3 rounded-full bg-[#FF6B00] hover:bg-[#EA580C] text-white font-bold text-sm transition cursor-pointer shadow-lg"
                >
                  S&apos;inscrire
                </button>
              </form>
            )}
          </div>
        </section>
      </main>

      {/* FOOTER CLIENT STRICTEMENT SÉPARÉ DE L'ADMINISTRATION */}
      <footer className="bg-white border-t border-slate-200/80 pt-10 pb-6 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 text-xs text-slate-600">
          <div className="space-y-2.5">
            <div className="font-display font-extrabold text-base text-[#0B2447]">
              {initialSettings.storeName}
            </div>
            <p className="leading-relaxed">{initialSettings.slogan}</p>
            <div className="inline-flex items-center gap-1.5 text-emerald-700 font-semibold">
              <Lock className="w-3.5 h-3.5" />
              Paiement sécurisé FedaPay
            </div>
          </div>

          <div className="space-y-2">
            <div className="font-bold text-[#0B2447]">Navigation</div>
            <ul className="space-y-1.5">
              <li>
                <a href="#catalogue" className="hover:text-[#FF6B00] transition">
                  Catalogue des articles
                </a>
              </li>
              {initialCategories.map((cat) => (
                <li key={cat.id}>
                  <button
                    type="button"
                    onClick={() => handleCategoryPick(cat.slug)}
                    className="hover:text-[#FF6B00] transition cursor-pointer text-left"
                  >
                    {cat.name}
                  </button>
                </li>
              ))}
              <li>
                <Link href="/compte" className="hover:text-[#FF6B00] transition">
                  Mon Espace Client &amp; Suivi
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2">
            <div className="font-bold text-[#0B2447]">Boutique Porto-Novo</div>
            <p className="flex items-start gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#FF6B00] shrink-0 mt-0.5" />
              <span>{initialSettings.addressCotonou}</span>
            </p>
            <p className="flex items-center gap-1.5">
              <MessageCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>WhatsApp : {initialSettings.whatsappNumber}</span>
            </p>
          </div>

          <div className="space-y-2">
            <div className="font-bold text-[#0B2447]">Retrait &amp; Livraison</div>
            <p>Retrait boutique (Hounsa) : 0 FCFA</p>
            <p>
              Livreur Porto-Novo :{" "}
              {formatFcfa(initialSettings.cotonouDeliveryFee)}
            </p>
            <p>
              Livreur Cotonou &amp; Bénin :{" "}
              {formatFcfa(initialSettings.otherCitiesDeliveryFee)}
            </p>
          </div>
        </div>

        <div className="max-w-7xl mx-auto mt-8 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            <span>
              © {new Date().getFullYear()} {initialSettings.storeName} — Porto-Novo,
              Bénin.
            </span>
            <a href="/confidentialite" className="hover:text-[#0F2C6B] transition">
              Confidentialité
            </a>
            <a href="/cgv" className="hover:text-[#0F2C6B] transition">
              CGV
            </a>
            <a href="/mentions-legales" className="hover:text-[#0F2C6B] transition">
              Mentions légales
            </a>
            <a href="/cookies" className="hover:text-[#0F2C6B] transition">
              Cookies
            </a>
          </div>
          <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
            <Lock className="w-3 h-3" />
            <span>Paiement vérifié par FedaPay</span>
          </span>
        </div>
      </footer>

      <ProductModal
        product={activeProduct}
        onClose={() => setActiveProduct(null)}
      />
      <CartDrawer settings={settingsForDrawer(initialSettings)} />
    </div>
  );
}

function settingsForDrawer(s: StoreSettingsDTO): StoreSettingsDTO {
  return s;
}
