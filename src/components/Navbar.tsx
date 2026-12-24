"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Search,
  ShoppingBag,
  User,
  ShieldCheck,
  Home,
  LayoutGrid,
  Sparkles,
  MapPin,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";

interface NavbarProps {
  storeName: string;
  storeLogo?: string;
  announcementText?: string;
  searchQuery?: string;
  onSearchChange?: (q: string) => void;
  onResetCategory?: () => void;
}

export function Navbar({
  storeName,
  storeLogo,
  announcementText,
  searchQuery = "",
  onSearchChange,
  onResetCategory,
}: NavbarProps) {
  const pathname = usePathname();
  const { user, cartCount, cartPulse, setIsCartOpen } = useStore();

  return (
    <>
      {/* Barre de progression cinématique supprimée à la demande de l'utilisateur */}
      {/* <div
        aria-hidden="true"
        className="fixed top-0 left-0 right-0 h-[3px] z-[60] pointer-events-none bg-transparent"
      >
        <div
          id="sc-scroll-progress"
          className="h-full w-full origin-left scale-x-0 bg-gradient-to-r from-[#FF6B00] via-[#FF8C38] to-amber-300 shadow-[0_0_10px_rgba(255,107,0,0.85)]"
        />
      </div> */}

      {/* Bandeau d'annonces défilant haute visibilité */}
      {announcementText && (
        <div className="bg-[#06132B] text-white text-xs py-2 overflow-hidden border-b border-white/10">
          <div className="animate-marquee flex items-center gap-10 whitespace-nowrap">
            {[0, 1, 2, 3].map((idx) => (
              <span key={idx} className="inline-flex items-center gap-2.5 text-slate-100">
                <Sparkles className="w-3.5 h-3.5 text-[#FF7A1A] shrink-0" />
                <span>{announcementText}</span>
                <span className="text-[#FF8C38] font-bold">
                  • Porto-Novo • Quartier Hounsa
                </span>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Header Bleu Marine / Bleu Roi + Accent Orange Vif */}
      <header className="sticky top-0 z-40 bg-gradient-to-r from-[#081A3B] via-[#0F2C6B] to-[#1D4ED8] text-white shadow-lg shadow-blue-950/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="h-16 md:h-[74px] flex items-center justify-between gap-3">
            {/* Logo BIDOSSESSI */}
            <Link
              href="/"
              onClick={() => onResetCategory?.()}
              className="flex items-center gap-3 shrink-0 group"
            >
              {storeLogo ? (
                <img
                  src={storeLogo}
                  alt={`Logo ${storeName}`}
                  className="w-10 h-10 rounded-xl object-cover bg-white shadow-lg group-hover:scale-105 transition-transform"
                />
              ) : (
                <div className="w-10 h-10 rounded-xl bg-[#FF6B00] text-white flex items-center justify-center font-display font-extrabold text-lg shadow-lg shadow-orange-600/30 group-hover:scale-105 transition-transform">
                  B
                </div>
              )}
              <div className="leading-tight">
                <span className="font-display font-extrabold text-base md:text-lg tracking-wide block">
                  {storeName}
                </span>
                <span className="text-[10px] md:text-[11px] text-blue-100 flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-[#FF8C38]" />
                  Porto-Novo • Hounsa
                </span>
              </div>
            </Link>

            {/* Barre de recherche Desktop */}
            {onSearchChange ? (
              <div className="hidden md:flex flex-1 max-w-lg mx-4">
                <div className="relative w-full">
                  <Search className="w-4 h-4 text-blue-200 absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => onSearchChange(e.target.value)}
                    placeholder="Rechercher électroménager, sacs, chaussures, beauté..."
                    className="w-full pl-10 pr-4 py-2.5 rounded-full bg-white/12 border border-white/25 text-sm text-white placeholder:text-blue-100/80 focus:outline-none focus:bg-white focus:text-slate-900 focus:placeholder:text-slate-400 transition-all"
                  />
                </div>
              </div>
            ) : (
              <div className="hidden md:flex flex-1 justify-center">
                <Link
                  href="/"
                  className="text-sm font-semibold text-blue-100 hover:text-white transition"
                >
                  ← Retour à la boutique {storeName}
                </Link>
              </div>
            )}

            {/* Actions Client uniquement (Admin séparé) */}
            <div className="flex items-center gap-2.5">
              <span className="hidden lg:inline-flex items-center gap-1.5 text-xs font-semibold text-blue-100 bg-white/10 px-3 py-1.5 rounded-full border border-white/15">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />
                Paiement Sécurisé
              </span>

              <Link
                href="/compte"
                className="hidden md:inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/12 hover:bg-white/20 border border-white/25 text-xs font-bold transition"
              >
                <User className="w-4 h-4 text-[#FF8C38]" />
                <span>{user ? user.fullName.split(" ")[0] : "Espace Client"}</span>
              </Link>

              <button
                type="button"
                data-cart-target="desktop"
                onClick={() => setIsCartOpen(true)}
                className={`btn-shimmer relative inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#FF6B00] hover:bg-[#EA580C] text-white font-bold text-xs sm:text-sm shadow-lg shadow-orange-600/30 hover:-translate-y-0.5 transition-all cursor-pointer ${
                  cartPulse ? "animate-pop-scale" : ""
                }`}
              >
                <ShoppingBag className="w-4 h-4" />
                <span className="hidden sm:inline">Panier</span>
                <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-white text-[#0B2447] text-[11px] font-extrabold flex items-center justify-center">
                  {cartCount}
                </span>
              </button>
            </div>
          </div>

          {/* Recherche Mobile (style app Android) */}
          {onSearchChange && (
            <div className="md:hidden pb-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder="Chercher un article BIDOSSESSI..."
                  className="w-full pl-9 pr-3 py-2.5 rounded-2xl bg-white text-slate-900 text-sm placeholder:text-slate-400 focus:outline-none shadow-sm"
                />
              </div>
            </div>
          )}
        </div>
      </header>

      {/* Barre de navigation flottante Android (Client uniquement) */}
      <nav
        aria-label="Navigation mobile"
        className="md:hidden fixed bottom-3 left-3 right-3 z-50 rounded-3xl bg-[#081A3B]/95 backdrop-blur-xl text-white border border-white/15 shadow-2xl px-2 py-2"
      >
        <div className="grid grid-cols-4 gap-1 items-center">
          <Link
            href="/"
            className={`flex flex-col items-center justify-center py-1.5 rounded-2xl text-[11px] font-semibold transition ${
              pathname === "/"
                ? "bg-[#FF6B00] text-white shadow-md"
                : "text-blue-100/80"
            }`}
          >
            <Home className="w-4 h-4 mb-0.5" />
            <span>Accueil</span>
          </Link>

          <Link
            href="/#catalogue"
            className="flex flex-col items-center justify-center py-1.5 rounded-2xl text-[11px] font-semibold text-blue-100/80 hover:text-white transition"
          >
            <LayoutGrid className="w-4 h-4 mb-0.5" />
            <span>Articles</span>
          </Link>

          <button
            type="button"
            data-cart-target="mobile"
            onClick={() => setIsCartOpen(true)}
            className={`relative flex flex-col items-center justify-center py-1.5 rounded-2xl text-[11px] font-semibold text-blue-100/80 hover:text-white transition cursor-pointer ${
              cartPulse ? "animate-pop-scale" : ""
            }`}
          >
            <div className="relative">
              <ShoppingBag className="w-4 h-4 mb-0.5" />
              {cartCount > 0 && (
                <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-[#FF6B00] text-white text-[10px] font-extrabold flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </div>
            <span>Panier</span>
          </button>

          <Link
            href="/compte"
            className={`flex flex-col items-center justify-center py-1.5 rounded-2xl text-[11px] font-semibold transition ${
              pathname === "/compte"
                ? "bg-[#FF6B00] text-white shadow-md"
                : "text-blue-100/80"
            }`}
          >
            <User className="w-4 h-4 mb-0.5" />
            <span>Compte</span>
          </Link>
        </div>
      </nav>
    </>
  );
}
