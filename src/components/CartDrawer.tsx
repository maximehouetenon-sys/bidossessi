"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  X,
  Trash2,
  Plus,
  Minus,
  ShieldCheck,
  Truck,
  Lock,
  MapPin,
  ArrowRight,
  Receipt,
  Store,
  Tag,
  CreditCard,
  UserCheck,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { BENIN_CITIES, formatFcfa, type StoreSettingsDTO } from "@/lib/format";
import { secureFetch } from "@/lib/csrf-client";

interface CartDrawerProps {
  settings: StoreSettingsDTO;
}

export function CartDrawer({ settings }: CartDrawerProps) {
  const {
    user,
    refreshUser,
    cart,
    isCartOpen,
    setIsCartOpen,
    updateCartQty,
    removeFromCart,
    clearCart,
    showToast,
  } = useStore();

  const [step, setStep] = useState<"CART" | "CHECKOUT">("CART");
  const [fulfillmentType, setFulfillmentType] = useState<"PICKUP" | "DELIVERY">(
    "PICKUP"
  );
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [city, setCity] = useState<string>("Porto-Novo");
  const [address, setAddress] = useState("");
  const [deliveryNotes, setDeliveryNotes] = useState("");
  const [promoCode, setPromoCode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // Mini connexion rapide inline si le client n'est pas encore authentifié
  const [quickEmail, setQuickEmail] = useState("");
  const [quickPassword, setQuickPassword] = useState("");
  const [quickLoading, setQuickLoading] = useState(false);
  const [quickError, setQuickError] = useState("");

  useEffect(() => {
    if (user) {
      setCustomerName((prev) => prev || user.fullName);
      setCustomerPhone((prev) => prev || user.phone);
      setCity((prev) => prev || user.city || "Porto-Novo");
      setAddress((prev) => prev || user.address);
    }
  }, [user]);

  if (!isCartOpen) return null;

  const subtotal = cart.reduce(
    (sum, item) => sum + item.retailPrice * item.quantity,
    0
  );

  const cityNorm = city.toLowerCase();
  const isLocalPortoNovo = cityNorm === "porto-novo" || cityNorm === "sèmè-podji";
  const baseDelivery = isLocalPortoNovo
    ? settings.cotonouDeliveryFee
    : settings.otherCitiesDeliveryFee;

  const deliveryFee =
    fulfillmentType === "PICKUP"
      ? 0
      : settings.freeDeliveryThreshold > 0 &&
        subtotal >= settings.freeDeliveryThreshold
      ? 0
      : cart.length > 0
      ? baseDelivery
      : 0;

  const estimatedTotal = subtotal + deliveryFee;

  const closeDrawer = () => {
    setIsCartOpen(false);
    setStep("CART");
    setErrorMsg("");
  };

  const handleQuickLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setQuickError("");
    setQuickLoading(true);
    try {
      const res = await secureFetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: quickEmail, password: quickPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setQuickError(data.error ?? "Connexion impossible.");
        return;
      }
      await refreshUser();
      showToast("Session client activée ! Vous pouvez payer via FedaPay.", "success");
    } catch {
      setQuickError("Erreur réseau.");
    } finally {
      setQuickLoading(false);
    }
  };

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setErrorMsg("Connectez-vous à votre compte client pour payer via FedaPay.");
      return;
    }
    setErrorMsg("");
    setSubmitting(true);

    try {
      const res = await secureFetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName,
          customerPhone,
          fulfillmentType,
          city: fulfillmentType === "PICKUP" ? "Porto-Novo" : city,
          address:
            fulfillmentType === "PICKUP"
              ? "Retrait boutique BIDOSSESSI Hounsa"
              : address,
          deliveryNotes,
          paymentMethod: "FEDAPAY",
          promoCode,
          items: cart.map((i) => ({
            productId: i.productId,
            quantity: i.quantity,
            variant: i.variant,
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error ?? "Impossible d'initialiser le paiement FedaPay.");
        return;
      }

      clearCart();
      if (data.order?.paymentRedirectUrl) {
        showToast("Redirection vers la passerelle FedaPay sécurisée…", "info");
        setIsCartOpen(false);
        window.location.href = data.order.paymentRedirectUrl;
        return;
      }

      setIsCartOpen(false);
      window.location.href = `/paiement/${encodeURIComponent(data.order.orderNumber)}`;
    } catch {
      setErrorMsg("Erreur réseau. Veuillez réessayer.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Panier et paiement FedaPay"
      className="fixed inset-0 z-[80] bg-slate-950/65 backdrop-blur-sm flex justify-end items-end md:items-stretch"
      onClick={closeDrawer}
    >
      <aside
        className="animate-slide-right w-full md:max-w-[470px] bg-[#F4F6FA] h-[92vh] md:h-full rounded-t-[28px] md:rounded-none md:rounded-l-[28px] shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* En-tête */}
        <div className="bg-gradient-to-r from-[#081A3B] via-[#0F2C6B] to-[#1D4ED8] text-white px-5 py-4 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-display font-bold text-lg">
                {step === "CART" ? "Mon Panier" : "Retrait / Livraison & FedaPay"}
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-[#FF6B00] text-white text-[11px] font-bold">
                {cart.reduce((a, b) => a + b.quantity, 0)} art.
              </span>
            </div>
            <p className="text-[11px] text-blue-100 flex items-center gap-1 mt-0.5">
              <Lock className="w-3 h-3 text-emerald-300" />
              Paiement unique FedaPay • {settings.storeName}
            </p>
          </div>
          <button
            type="button"
            onClick={closeDrawer}
            className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center transition cursor-pointer"
            aria-label="Fermer le panier"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Barre trajet dynamique */}
        <div className="bg-white border-b border-slate-200/80 px-5 py-3 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2 font-semibold text-slate-700">
            <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-[#0F2C6B] font-bold">
              Hounsa, Porto-Novo
            </span>
            <ArrowRight className="w-3.5 h-3.5 text-[#FF6B00]" />
            <span className="px-2.5 py-1 rounded-lg bg-orange-50 text-[#EA580C] font-bold flex items-center gap-1">
              {fulfillmentType === "PICKUP" ? (
                <>
                  <Store className="w-3 h-3" />
                  Retrait Boutique (0 F)
                </>
              ) : (
                <>
                  <MapPin className="w-3 h-3" />
                  Livreur → {city}
                </>
              )}
            </span>
          </div>
        </div>

        {/* Contenu */}
        <div className="flex-1 overflow-y-auto p-5 space-y-3.5">
          {step === "CART" && (
            <>
              {cart.length === 0 ? (
                <div className="bg-white rounded-3xl p-8 text-center border border-slate-200/70 space-y-3 my-8">
                  <div className="w-14 h-14 mx-auto rounded-2xl bg-blue-50 text-[#0F2C6B] flex items-center justify-center">
                    <Receipt className="w-7 h-7" />
                  </div>
                  <h3 className="font-display font-bold text-slate-900">
                    Votre panier est vide
                  </h3>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Commandez depuis chez vous pour éviter la file en boutique ou
                    recevez votre colis par livreur.
                  </p>
                  <button
                    type="button"
                    onClick={closeDrawer}
                    className="mt-2 px-5 py-2.5 rounded-full bg-[#FF6B00] hover:bg-[#EA580C] text-white text-xs font-bold transition cursor-pointer"
                  >
                    Découvrir les articles
                  </button>
                </div>
              ) : (
                cart.map((item) => (
                  <div
                    key={`${item.productId}-${item.variant}`}
                    className="bg-white rounded-3xl p-4 border border-slate-200/80 shadow-xs"
                  >
                    <div className="flex gap-3.5">
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        className="w-20 h-20 rounded-2xl object-cover bg-slate-100 shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="font-bold text-sm text-[#0B2447] line-clamp-2">
                            {item.name}
                          </h4>
                          <button
                            type="button"
                            onClick={() =>
                              removeFromCart(item.productId, item.variant)
                            }
                            className="text-slate-400 hover:text-rose-600 p-1 cursor-pointer"
                            aria-label={`Retirer ${item.name}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        <div className="mt-1">
                          <span className="text-[11px] px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-600 font-semibold">
                            {item.variant}
                          </span>
                        </div>

                        <div className="flex items-center justify-between mt-3">
                          <div className="flex items-center gap-1.5 bg-[#F4F6FA] rounded-full p-0.5 border border-slate-200">
                            <button
                              type="button"
                              aria-label="Diminuer la quantité"
                              onClick={() =>
                                updateCartQty(
                                  item.productId,
                                  item.variant,
                                  item.quantity - 1
                                )
                              }
                              className="w-7 h-7 rounded-full bg-white flex items-center justify-center text-slate-700 shadow-xs cursor-pointer"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="w-7 text-center text-xs font-bold">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              aria-label="Augmenter la quantité"
                              onClick={() =>
                                updateCartQty(
                                  item.productId,
                                  item.variant,
                                  item.quantity + 1
                                )
                              }
                              className="w-7 h-7 rounded-full bg-white flex items-center justify-center text-slate-700 shadow-xs cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <div className="text-right">
                            <div className="text-sm font-extrabold text-[#FF6B00]">
                              {formatFcfa(item.retailPrice * item.quantity)}
                            </div>
                            <div className="text-[10px] text-slate-500">
                              {formatFcfa(item.retailPrice)} / u
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </>
          )}

          {step === "CHECKOUT" && (
            <div className="space-y-4">
              {!user && (
                <div className="bg-white rounded-3xl p-4 border-2 border-[#0F2C6B]/25 space-y-3 shadow-xs">
                  <div className="flex items-start gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-blue-50 text-[#0F2C6B] flex items-center justify-center shrink-0">
                      <UserCheck className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="font-display font-bold text-sm text-[#0B2447]">
                        Connexion client requise
                      </h3>
                      <p className="text-[11px] text-slate-500 leading-relaxed">
                        Chaque commande est liée uniquement à votre compte chiffré.
                        Connectez-vous ici sans perdre votre panier :
                      </p>
                    </div>
                  </div>

                  <form onSubmit={handleQuickLogin} className="space-y-2">
                    <input
                      type="email"
                      required
                      value={quickEmail}
                      onChange={(e) => setQuickEmail(e.target.value)}
                      placeholder="Votre e-mail client"
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-[#0F2C6B]"
                    />
                    <input
                      type="password"
                      required
                      value={quickPassword}
                      onChange={(e) => setQuickPassword(e.target.value)}
                      placeholder="Mot de passe"
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-[#0F2C6B]"
                    />
                    {quickError && (
                      <p className="text-[11px] font-semibold text-rose-600">
                        {quickError}
                      </p>
                    )}
                    <div className="flex items-center gap-2">
                      <button
                        type="submit"
                        disabled={quickLoading}
                        className="flex-1 py-2.5 rounded-xl bg-[#0F2C6B] hover:bg-[#081A3B] text-white text-xs font-bold cursor-pointer"
                      >
                        {quickLoading ? "Connexion..." : "Me connecter"}
                      </button>
                      <Link
                        href="/compte"
                        onClick={() => setIsCartOpen(false)}
                        className="px-3.5 py-2.5 rounded-xl bg-orange-50 text-[#FF6B00] text-xs font-bold hover:bg-orange-100"
                      >
                        Créer un compte
                      </Link>
                    </div>
                  </form>
                </div>
              )}

              <form
                id="checkout-form"
                onSubmit={handleCheckoutSubmit}
                className="space-y-4"
              >
                {/* Choix Retrait en Boutique vs Livraison par Livreur */}
                <div className="bg-white rounded-3xl p-4 border border-slate-200/80 space-y-2.5">
                  <h3 className="font-display font-bold text-sm text-[#0B2447]">
                    Comment souhaitez-vous recevoir vos articles ?
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setFulfillmentType("PICKUP")}
                      className={`text-left p-3.5 rounded-2xl border-2 transition cursor-pointer ${
                        fulfillmentType === "PICKUP"
                          ? "border-emerald-600 bg-emerald-50/70"
                          : "border-slate-200 hover:border-slate-300"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <Store className="w-4 h-4 text-emerald-700" />
                        <span className="text-[11px] font-extrabold text-emerald-700">
                          0 FCFA
                        </span>
                      </div>
                      <div className="text-xs font-extrabold text-[#0B2447]">
                        Retrait en boutique
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                        Passez récupérer à Hounsa sans faire la queue.
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setFulfillmentType("DELIVERY")}
                      className={`text-left p-3.5 rounded-2xl border-2 transition cursor-pointer ${
                        fulfillmentType === "DELIVERY"
                          ? "border-[#FF6B00] bg-orange-50/70"
                          : "border-slate-200 hover:border-slate-300"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <Truck className="w-4 h-4 text-[#FF6B00]" />
                        <span className="text-[11px] font-extrabold text-[#FF6B00]">
                          +{formatFcfa(baseDelivery)}
                        </span>
                      </div>
                      <div className="text-xs font-extrabold text-[#0B2447]">
                        Livraison par livreur
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                        Livré chez vous ou au bureau avec frais livreur.
                      </p>
                    </button>
                  </div>
                </div>

                {/* Coordonnées client */}
                <div className="bg-white rounded-3xl p-4 border border-slate-200/80 space-y-3">
                  <h3 className="font-display font-bold text-sm text-[#0B2447]">
                    Vos coordonnées
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Nom complet
                      </label>
                      <input
                        required
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder="Ex: Adjovi Houngbédji"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#0F2C6B]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Téléphone / MoMo Bénin
                      </label>
                      <input
                        required
                        value={customerPhone}
                        onChange={(e) => setCustomerPhone(e.target.value)}
                        placeholder="+229 01 97 XX XX XX"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#0F2C6B]"
                      />
                    </div>
                  </div>

                  {fulfillmentType === "DELIVERY" && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">
                          Ville de livraison
                        </label>
                        <select
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:border-[#0F2C6B]"
                        >
                          {BENIN_CITIES.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">
                          Quartier / Repère précis
                        </label>
                        <input
                          required
                          value={address}
                          onChange={(e) => setAddress(e.target.value)}
                          placeholder="Ex: Ouando, face pharmacie..."
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#0F2C6B]"
                        />
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Note (optionnel)
                      </label>
                      <input
                        value={deliveryNotes}
                        onChange={(e) => setDeliveryNotes(e.target.value)}
                        placeholder={
                          fulfillmentType === "PICKUP"
                            ? "Heure estimée de passage..."
                            : "Créneau, appel avant..."
                        }
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#0F2C6B]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1 flex items-center gap-1">
                        <Tag className="w-3 h-3 text-[#FF6B00]" />
                        Code promo (optionnel)
                      </label>
                      <input
                        value={promoCode}
                        onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                        placeholder="Ex: HOUNSA5"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono uppercase focus:outline-none focus:border-[#0F2C6B]"
                      />
                    </div>
                  </div>
                </div>

                {/* Passerelle Unique FedaPay */}
                <div className="bg-white rounded-3xl p-4 border-2 border-[#0F2C6B]/30 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display font-bold text-sm text-[#0B2447] flex items-center gap-2">
                      <CreditCard className="w-4 h-4 text-[#FF6B00]" />
                      Paiement unique : FedaPay Sécurisé
                    </h3>
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-extrabold">
                      EXCLUSIF
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Après validation, vous êtes immédiatement redirigé vers la page
                    officielle <strong>FedaPay</strong> pour régler par{" "}
                    <strong>MTN MoMo, Moov Money, Celtiis Cash ou Carte</strong>.
                    Les fonds vont directement sur le compte de l&apos;entreprise.
                  </p>
                </div>

                {errorMsg && (
                  <div className="rounded-2xl bg-rose-50 border border-rose-200 p-3 text-xs font-semibold text-rose-700">
                    {errorMsg}
                  </div>
                )}
              </form>
            </div>
          )}
        </div>

        {/* Pied de ticket */}
        {cart.length > 0 && (
          <div className="bg-white border-t border-slate-200 p-5 space-y-3 shadow-[0_-8px_30px_rgba(15,23,42,0.06)]">
            <div className="ticket-divider pt-3 space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Sous-total articles</span>
                <span className="font-bold text-slate-900">{formatFcfa(subtotal)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>
                  {fulfillmentType === "PICKUP"
                    ? "Retrait boutique Hounsa"
                    : `Livreur (${city})`}
                </span>
                <span className="font-semibold text-slate-900">
                  {deliveryFee === 0 ? "0 FCFA (Gratuit)" : formatFcfa(deliveryFee)}
                </span>
              </div>
              <div className="flex justify-between text-base font-extrabold text-[#0B2447] pt-1">
                <span>Total à payer via FedaPay</span>
                <span className="text-[#FF6B00]">{formatFcfa(estimatedTotal)}</span>
              </div>
            </div>

            {step === "CART" ? (
              <button
                type="button"
                onClick={() => setStep("CHECKOUT")}
                className="btn-shimmer w-full py-3.5 rounded-2xl bg-[#FF6B00] hover:bg-[#EA580C] text-white font-bold text-sm shadow-lg shadow-orange-600/25 flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <span>Choisir retrait / livraison &amp; Payer</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setStep("CART")}
                  className="px-4 py-3.5 rounded-2xl bg-slate-100 text-slate-700 font-bold text-xs cursor-pointer"
                >
                  Retour
                </button>
                <button
                  type="submit"
                  form="checkout-form"
                  disabled={submitting || !user}
                  className="btn-shimmer flex-1 py-3.5 rounded-2xl bg-[#FF6B00] hover:bg-[#EA580C] text-white font-bold text-sm shadow-lg shadow-orange-600/25 flex items-center justify-center gap-2 transition disabled:opacity-50 cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>
                    {submitting
                      ? "Connexion à FedaPay..."
                      : `Payer via FedaPay (${formatFcfa(estimatedTotal)})`}
                  </span>
                </button>
              </div>
            )}
          </div>
        )}
      </aside>
    </div>
  );
}
