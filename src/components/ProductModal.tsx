"use client";

import React, { useRef, useState } from "react";
import {
  X,
  ShieldCheck,
  Package,
  Minus,
  Plus,
  ShoppingBag,
  MapPin,
} from "lucide-react";
import { formatFcfa, type ProductDTO } from "@/lib/format";
import { useStore } from "@/context/StoreContext";

interface ProductModalProps {
  product: ProductDTO | null;
  onClose: () => void;
}

export function ProductModal({ product, onClose }: ProductModalProps) {
  const { addToCart, setIsCartOpen } = useStore();
  const [selectedVariant, setSelectedVariant] = useState<string>("");
  const [qty, setQty] = useState<number>(1);
  const imgBoxRef = useRef<HTMLDivElement>(null);

  if (!product) return null;

  const activeVariant = selectedVariant || product.variants[0] || "Standard";
  const totalFcfa = product.retailPrice * qty;

  const handleAdd = (openCartAfter: boolean) => {
    addToCart(product, qty, activeVariant, imgBoxRef.current);
    onClose();
    if (openCartAfter) {
      setIsCartOpen(true);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-product-title"
      className="fixed inset-0 z-[70] flex items-end md:items-center justify-center bg-slate-950/65 backdrop-blur-sm p-0 md:p-6"
      onClick={onClose}
    >
      <div
        className="animate-slide-up bg-white w-full max-w-4xl rounded-t-[28px] md:rounded-[28px] shadow-2xl overflow-hidden max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Poignée Android Bottom Sheet */}
        <div className="md:hidden flex justify-center pt-3 pb-1">
          <div className="w-12 h-1.5 rounded-full bg-slate-300" />
        </div>

        {/* En-tête modal */}
        <div className="flex items-center justify-between px-5 sm:px-7 py-3.5 border-b border-slate-100">
          <div className="flex items-center gap-2 text-xs font-bold text-[#0F2C6B] bg-blue-50 px-3 py-1 rounded-full border border-blue-100">
            <Package className="w-3.5 h-3.5 text-[#FF6B00]" />
            <span>{product.categoryName}</span>
            <span className="text-blue-300">•</span>
            <span>{product.originTag}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-700 transition cursor-pointer"
            aria-label="Fermer la fiche produit"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Corps */}
        <div className="overflow-y-auto p-5 sm:p-7 grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
          <div className="space-y-3">
            <div
              ref={imgBoxRef}
              className="relative aspect-square rounded-3xl bg-[#F4F6FA] border border-slate-200/70 overflow-hidden group"
            >
              <img
                src={product.imageUrl}
                alt={product.name}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
              {product.badge && (
                <span className="absolute top-4 left-4 px-3 py-1 rounded-full bg-[#FF6B00] text-white text-xs font-bold shadow-md">
                  {product.badge}
                </span>
              )}
              <span className="absolute bottom-4 right-4 px-3 py-1.5 rounded-2xl bg-white/95 backdrop-blur-md text-xs font-bold text-slate-800 shadow-sm border border-slate-200">
                Stock disponible : {product.stock}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs text-slate-500 px-1">
              <span>Réf : {product.sku}</span>
              <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                <ShieldCheck className="w-3.5 h-3.5" />
                Qualité contrôlée BIDOSSESSI
              </span>
            </div>
          </div>

          <div className="flex flex-col justify-between gap-5">
            <div className="space-y-4">
              <div>
                <h2
                  id="modal-product-title"
                  className="font-display text-xl sm:text-2xl font-extrabold text-[#0B2447] leading-snug"
                >
                  {product.name}
                </h2>
                <div className="mt-2.5 flex items-baseline gap-3">
                  <span className="font-display text-2xl sm:text-3xl font-extrabold text-[#FF6B00]">
                    {formatFcfa(product.retailPrice)}
                  </span>
                  <span className="text-xs font-semibold text-slate-500">
                    Prix unitaire TTC
                  </span>
                </div>
                <p className="text-sm text-slate-600 mt-3 leading-relaxed">
                  {product.description}
                </p>
              </div>

              {/* Variantes */}
              {product.variants.length > 0 && (
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                    Variante / Taille :{" "}
                    <span className="text-[#0F2C6B]">{activeVariant}</span>
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {product.variants.map((v) => {
                      const active = activeVariant === v;
                      return (
                        <button
                          key={v}
                          type="button"
                          onClick={() => setSelectedVariant(v)}
                          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                            active
                              ? "bg-[#0F2C6B] text-white border-[#0F2C6B] shadow-sm"
                              : "bg-white text-slate-700 border-slate-200 hover:border-[#FF6B00]"
                          }`}
                        >
                          {v}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Encadré retrait / livraison Porto-Novo Hounsa */}
              <div className="rounded-2xl bg-[#F4F6FA] border border-slate-200/80 p-3.5 text-xs text-slate-700 flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#FF6B00] shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-[#0B2447]">
                    Disponible à Porto-Novo (Quartier Hounsa)
                  </div>
                  <div className="text-slate-500 mt-0.5">
                    Expédition rapide vers Cotonou, Abomey-Calavi, Parakou et toutes les
                    villes du Bénin.
                  </div>
                </div>
              </div>
            </div>

            {/* Quantité + Actions */}
            <div className="pt-3 border-t border-slate-100 space-y-3">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-2 bg-[#F4F6FA] rounded-full p-1 border border-slate-200">
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    className="w-9 h-9 rounded-full bg-white shadow-sm flex items-center justify-center text-slate-700 hover:bg-blue-50 cursor-pointer"
                    aria-label="Diminuer la quantité"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <input
                    type="number"
                    aria-label="Quantité"
                    min={1}
                    max={Math.max(1, product.stock)}
                    value={qty}
                    onChange={(e) => {
                      const v = parseInt(e.target.value, 10);
                      if (!Number.isNaN(v)) {
                        setQty(Math.max(1, Math.min(product.stock, v)));
                      }
                    }}
                    className="w-12 text-center bg-transparent font-bold text-slate-900 text-sm focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setQty((q) => Math.min(Math.max(1, product.stock), q + 1))
                    }
                    className="w-9 h-9 rounded-full bg-white shadow-sm flex items-center justify-center text-slate-700 hover:bg-blue-50 cursor-pointer"
                    aria-label="Augmenter la quantité"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <div className="text-right">
                  <div className="text-xs text-slate-500">Total</div>
                  <div className="text-xl font-extrabold text-[#0B2447]">
                    {formatFcfa(totalFcfa)}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={product.stock <= 0}
                  onClick={() => handleAdd(false)}
                  className="btn-shimmer w-full py-3.5 px-5 rounded-2xl border-2 border-[#0F2C6B] text-[#0F2C6B] font-bold text-sm hover:bg-blue-50 transition flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                >
                  <ShoppingBag className="w-4 h-4" />
                  Ajouter au panier
                </button>
                <button
                  type="button"
                  disabled={product.stock <= 0}
                  onClick={() => handleAdd(true)}
                  className="btn-shimmer w-full py-3.5 px-5 rounded-2xl bg-[#FF6B00] hover:bg-[#EA580C] text-white font-bold text-sm shadow-lg shadow-orange-600/25 transition flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                >
                  Commander maintenant
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
