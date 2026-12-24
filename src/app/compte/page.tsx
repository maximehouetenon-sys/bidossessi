"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  User,
  Package,
  LogOut,
  MapPin,
  Lock,
  Clock,
  Truck,
  Save,
  Store,
  KeyRound,
  CreditCard,
  RefreshCw,
  Users,
  Gift,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { Navbar } from "@/components/Navbar";
import { CartDrawer } from "@/components/CartDrawer";
import {
  BENIN_CITIES,
  formatFcfa,
  FULFILLMENT_LABELS,
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  type StoreSettingsDTO,
} from "@/lib/format";
import { secureFetch } from "@/lib/csrf-client";

interface OrderItemRow {
  id: number;
  product_name: string;
  unit_price_fcfa: number;
  quantity: number;
  variant: string;
  line_total_fcfa: number;
}

interface OrderRow {
  id: number;
  order_number: string;
  customer_name: string;
  customer_phone: string;
  city: string;
  address: string;
  fulfillment_type: "PICKUP" | "DELIVERY";
  pickup_code: string;
  payment_method: string;
  payment_status: string;
  order_status: string;
  subtotal_fcfa: number;
  delivery_fee_fcfa: number;
  total_fcfa: number;
  payment_reference: string;
  fedapay_tx_id: string;
  payment_checkout_url: string;
  created_at: string;
  items: OrderItemRow[];
}

const DEFAULT_SETTINGS: StoreSettingsDTO = {
  storeName: "BIDOSSESSI",
  slogan: "",
  whatsappNumber: "+229 01 97 00 00 00",
  addressCotonou: "Quartier Hounsa, Porto-Novo • Bénin",
  announcementText: "",
  cotonouDeliveryFee: 1000,
  otherCitiesDeliveryFee: 2000,
  freeDeliveryThreshold: 75000,
};

export default function ComptePage() {
  const { user, authLoading, refreshUser, logout, showToast } = useStore();

  const [mode, setMode] = useState<"LOGIN" | "REGISTER">("LOGIN");
  const [settings, setSettings] = useState<StoreSettingsDTO>(DEFAULT_SETTINGS);
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("Porto-Novo");
  const [address, setAddress] = useState("");
  const [authError, setAuthError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [pName, setPName] = useState("");
  const [pPhone, setPPhone] = useState("");
  const [pCity, setPCity] = useState("Porto-Novo");
  const [pAddress, setPAddress] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  // Affiliation
  const [aff, setAff] = useState<{
    affiliateCode: string;
    affiliateUrl: string;
    totalClicks: number;
    totalSalesCount: number;
    totalCommissionEarned: number;
    pendingCommission: number;
  } | null>(null);
  const [loadingAff, setLoadingAff] = useState(false);

  const [curPwd, setCurPwd] = useState("");
  const [newPwd, setNewPwd] = useState("");
  const [savingPwd, setSavingPwd] = useState(false);
  const [revoking, setRevoking] = useState(false);

  useEffect(() => {
    fetch("/api/catalog")
      .then((r) => r.json())
      .then((d) => {
        if (d.settings) setSettings(d.settings);
      })
      .catch(() => {});
  }, []);

  const loadOrders = useCallback(async () => {
    setLoadingOrders(true);
    try {
      const res = await fetch("/api/orders", {
        cache: "no-store",
        credentials: "same-origin",
      });
      if (res.ok) {
        const d = await res.json();
        setOrders(d.orders ?? []);
      }
    } finally {
      setLoadingOrders(false);
    }
  }, []);

  const loadAffiliate = useCallback(async () => {
    setLoadingAff(true);
    try {
      const res = await fetch("/api/affiliate/me", {
        cache: "no-store",
        credentials: "same-origin",
      });
      if (res.ok) {
        const d = await res.json();
        setAff({
          affiliateCode: d.affiliateCode,
          affiliateUrl: d.affiliateUrl,
          totalClicks: d.totalClicks,
          totalSalesCount: d.totalSalesCount,
          totalCommissionEarned: d.totalCommissionEarned,
          pendingCommission: d.pendingCommission,
        });
      }
    } finally {
      setLoadingAff(false);
    }
  }, []);

  useEffect(() => {
    if (user) {
      setPName(user.fullName);
      setPPhone(user.phone);
      setPCity(user.city);
      setPAddress(user.address);
      loadOrders();
      loadAffiliate();
    } else {
      setOrders([]);
      setAff(null);
    }
  }, [user, loadOrders]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setSubmitting(true);

    try {
      const endpoint =
        mode === "LOGIN" ? "/api/auth/login" : "/api/auth/register";
      const payload =
        mode === "LOGIN"
          ? { email, password }
          : { fullName, email, phone, password, city, address };

      const res = await secureFetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error ?? "Erreur d'authentification.");
        return;
      }
      await refreshUser();
      showToast(
        mode === "LOGIN"
          ? "Connexion réussie !"
          : "Compte client créé et chiffré avec succès !",
        "success"
      );
    } catch {
      setAuthError("Erreur réseau.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await secureFetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: pName,
          phone: pPhone,
          city: pCity,
          address: pAddress,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        await refreshUser();
        showToast("Profil mis à jour et chiffré en base.", "success");
      } else {
        showToast(data.error ?? "Erreur mise à jour", "error");
      }
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPwd(true);
    try {
      const res = await secureFetch("/api/auth/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scope: "CLIENT",
          currentPassword: curPwd,
          newPassword: newPwd,
        }),
      });
      const d = await res.json();
      if (!res.ok) {
        showToast(d.error ?? "Erreur changement mot de passe", "error");
        return;
      }
      setCurPwd("");
      setNewPwd("");
      showToast("Mot de passe modifié et anciennes sessions révoquées.", "success");
    } finally {
      setSavingPwd(false);
    }
  };

  const handleRevokeSessions = async () => {
    setRevoking(true);
    try {
      const res = await secureFetch("/api/auth/sessions/revoke", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scope: "CLIENT" }),
      });
      if (res.ok) {
        showToast("Toutes vos autres sessions client ont été révoquées.", "info");
      }
    } finally {
      setRevoking(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F6FA]">
      <Navbar storeName={settings.storeName} storeLogo={settings.storeLogo} />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-8 pb-24 space-y-6">
        {authLoading ? (
          <div className="bg-white rounded-3xl p-10 text-center text-sm text-slate-500">
            Vérification de votre session client chiffrée…
          </div>
        ) : !user ? (
          <div className="max-w-md mx-auto bg-white rounded-[28px] border border-slate-200/80 shadow-xl shadow-blue-950/5 p-6 sm:p-8 space-y-6">
            <div className="text-center space-y-2">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-[#0F2C6B] text-[#FF8C38] flex items-center justify-center">
                <Lock className="w-6 h-6" />
              </div>
              <h1 className="font-display text-2xl font-extrabold text-[#0B2447]">
                Espace Client {settings.storeName}
              </h1>
              <p className="text-xs text-slate-500">
                Accès isolé et chiffré pour suivre vos commandes et vos paiements
                FedaPay.
              </p>
            </div>

            <div className="grid grid-cols-2 bg-[#F4F6FA] p-1 rounded-2xl">
              <button
                type="button"
                onClick={() => {
                  setMode("LOGIN");
                  setAuthError("");
                }}
                className={`py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                  mode === "LOGIN"
                    ? "bg-[#0F2C6B] text-white shadow-sm"
                    : "text-slate-600"
                }`}
              >
                Connexion
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("REGISTER");
                  setAuthError("");
                }}
                className={`py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                  mode === "REGISTER"
                    ? "bg-[#0F2C6B] text-white shadow-sm"
                    : "text-slate-600"
                }`}
              >
                Créer un compte
              </button>
            </div>

            <form onSubmit={handleAuthSubmit} className="space-y-3.5">
              {mode === "REGISTER" && (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Nom complet
                    </label>
                    <input
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Ex: Koffi Mensah"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#0F2C6B]"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Téléphone Bénin
                      </label>
                      <input
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+229 01 97 ..."
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#0F2C6B]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Ville
                      </label>
                      <select
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
                      >
                        {BENIN_CITIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Quartier / Adresse
                    </label>
                    <input
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Ex: Hounsa, Porto-Novo..."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#0F2C6B]"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Adresse e-mail
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="vous@exemple.com"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#0F2C6B]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Mot de passe
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={
                    mode === "REGISTER"
                      ? "Min. 8 caractères (lettres + chiffres)"
                      : "••••••••"
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#0F2C6B]"
                />
              </div>

              {authError && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs font-semibold text-rose-700">
                  {authError}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="btn-shimmer w-full py-3.5 rounded-2xl bg-[#FF6B00] hover:bg-[#EA580C] text-white font-bold text-sm shadow-lg shadow-orange-600/20 transition cursor-pointer"
              >
                {submitting
                  ? "Vérification..."
                  : mode === "LOGIN"
                  ? "Se connecter"
                  : "Créer mon compte"}
              </button>
            </form>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="bg-white rounded-[28px] border border-slate-200/80 p-5 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#0F2C6B] to-[#1D4ED8] text-white flex items-center justify-center font-display font-extrabold text-xl">
                  {user.fullName.charAt(0).toUpperCase()}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h1 className="font-display text-xl font-extrabold text-[#0B2447]">
                      {user.fullName}
                    </h1>
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[11px] font-bold">
                      Client Vérifié
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {user.email} • {user.phone}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleRevokeSessions}
                  disabled={revoking}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-blue-50 hover:bg-blue-100 text-[#0F2C6B] text-xs font-bold transition cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  {revoking ? "Révocation..." : "Fermer autres appareils"}
                </button>
                <button
                  type="button"
                  onClick={logout}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-[#F4F6FA] hover:bg-rose-50 hover:text-rose-700 text-slate-700 text-xs font-bold transition cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  Déconnexion
                </button>
              </div>
            </div>
                          <div className="bg-white rounded-[28px] border border-slate-200/80 p-5 sm:p-6 space-y-4 shadow-xs">
                <h2 className="font-display font-bold text-base text-[#0B2447] flex items-center gap-2">
                  <Gift className="w-4 h-4 text-[#FF6B00]" />
                  Programme d&#39;affiliation BIDOSSESSI
                </h2>
                {loadingAff ? (
                  <p className="text-xs text-slate-500">Chargement de votre programme…</p>
                ) : aff ? (
                  <>
                    <p className="text-xs text-slate-500 leading-relaxed">
                      Partagez votre lien personnel et gagnez 5% commission sur chaque
                      commande réalisée via votre lien. Votre code unique est{" "}
                      <code className="px-1.5 py-0.5 rounded bg-[#F4F6FA] text-[#0F2C6B] font-mono font-bold text-xs">
                        {aff.affiliateCode}
                      </code>
                      .
                    </p>
                    <div className="grid grid-cols-3 gap-3">
                      <div className="rounded-2xl bg-[#F4F6FA] p-3 text-center">
                        <div className="font-display text-lg font-extrabold text-[#0F2C6B]">{aff.totalClicks}</div>
                        <div className="text-[10px] text-slate-500">Clics</div>
                      </div>
                      <div className="rounded-2xl bg-[#F4F6FA] p-3 text-center">
                        <div className="font-display text-lg font-extrabold text-[#0F2C6B]">{aff.totalSalesCount}</div>
                        <div className="text-[10px] text-slate-500">Ventes</div>
                      </div>
                      <div className="rounded-2xl bg-[#F4F6FA] p-3 text-center">
                        <div className="font-display text-lg font-extrabold text-[#FF6B00]">{aff.pendingCommission} FCFA</div>
                        <div className="text-[10px] text-slate-500">Commission</div>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <a
                        href={aff.affiliateUrl}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-[#0F2C6B] hover:bg-[#FF6B00] text-white text-xs font-bold transition cursor-pointer"
                      >
                        <Users className="w-3.5 h-3.5" />
                        Obtenir mon lien d&#39;affiliation
                      </a>
                      <button
                        type="button"
                        onClick={() => {
                          const msg = encodeURIComponent(
                            `Découvrez BIDOSSESSI à Porto-Novo ! Utilisez mon code ${aff.affiliateCode} : ${aff.affiliateUrl}`
                          );
                          window.open(`https://wa.me/?text=${msg}`, "_blank");
                        }}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-[#F4F6FA] hover:bg-slate-200 text-[#0B2447] text-xs font-bold transition cursor-pointer"
                      >
                        <Gift className="w-3.5 h-3.5" />
                        Partager sur WhatsApp
                      </button>
                    </div>
                  </>
                ) : (
                  <p className="text-xs text-slate-500">Connectez-vous pour accéder au programme d&#39;affiliation.</p>
                )}
              </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-4 space-y-5">
                <form
                  onSubmit={handleSaveProfile}
                  className="bg-white rounded-[28px] border border-slate-200/80 p-5 sm:p-6 space-y-4 shadow-xs"
                >
                  <h2 className="font-display font-bold text-base text-[#0B2447] flex items-center gap-2">
                    <User className="w-4 h-4 text-[#FF6B00]" />
                    Mes infos de livraison
                  </h2>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Nom complet
                    </label>
                    <input
                      required
                      value={pName}
                      onChange={(e) => setPName(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Téléphone / WhatsApp
                    </label>
                    <input
                      required
                      value={pPhone}
                      onChange={(e) => setPPhone(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Ville au Bénin
                    </label>
                    <select
                      value={pCity}
                      onChange={(e) => setPCity(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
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
                      Quartier / Adresse
                    </label>
                    <input
                      value={pAddress}
                      onChange={(e) => setPAddress(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="w-full py-3 rounded-2xl bg-[#0F2C6B] hover:bg-[#FF6B00] text-white text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer"
                  >
                    <Save className="w-4 h-4" />
                    {savingProfile ? "Enregistrement..." : "Mettre à jour"}
                  </button>
                </form>

                {/* Changement mot de passe */}
                <form
                  onSubmit={handleChangePassword}
                  className="bg-white rounded-[28px] border border-slate-200/80 p-5 sm:p-6 space-y-3.5 shadow-xs"
                >
                  <h2 className="font-display font-bold text-base text-[#0B2447] flex items-center gap-2">
                    <KeyRound className="w-4 h-4 text-[#FF6B00]" />
                    Sécurité du compte
                  </h2>
                  <input
                    type="password"
                    required
                    value={curPwd}
                    onChange={(e) => setCurPwd(e.target.value)}
                    placeholder="Mot de passe actuel"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                  <input
                    type="password"
                    required
                    value={newPwd}
                    onChange={(e) => setNewPwd(e.target.value)}
                    placeholder="Nouveau (min 10 car., Maj+min+chiffre)"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                  <button
                    type="submit"
                    disabled={savingPwd}
                    className="w-full py-2.5 rounded-2xl bg-slate-900 hover:bg-[#0F2C6B] text-white text-xs font-bold cursor-pointer"
                  >
                    {savingPwd ? "Mise à jour..." : "Changer mon mot de passe"}
                  </button>
                </form>
              </div>

              <div className="lg:col-span-8 space-y-4">
                <h2 className="font-display font-extrabold text-lg text-[#0B2447] flex items-center gap-2">
                  <Package className="w-5 h-5 text-[#FF6B00]" />
                  Mes commandes strictement privées ({orders.length})
                </h2>

                {loadingOrders ? (
                  <div className="bg-white rounded-3xl p-8 text-center text-sm text-slate-500">
                    Chargement de vos commandes…
                  </div>
                ) : orders.length === 0 ? (
                  <div className="bg-white rounded-3xl p-8 text-center border border-slate-200 space-y-3">
                    <p className="font-bold text-[#0B2447]">
                      Aucune commande enregistrée pour ce compte
                    </p>
                    <Link
                      href="/"
                      className="inline-block px-5 py-2.5 rounded-full bg-[#FF6B00] text-white text-xs font-bold"
                    >
                      Découvrir la boutique
                    </Link>
                  </div>
                ) : (
                  orders.map((order) => (
                    <div
                      key={order.id}
                      className="bg-white rounded-[26px] border border-slate-200/80 p-5 shadow-xs space-y-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-display font-extrabold text-sm text-[#0F2C6B]">
                              {order.order_number}
                            </span>
                            {order.pickup_code && (
                              <span className="px-2.5 py-0.5 rounded-full bg-emerald-600 text-white font-mono text-[11px] font-bold">
                                Code Retrait : {order.pickup_code}
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-1 flex flex-wrap items-center gap-1.5">
                            <Clock className="w-3 h-3" />
                            <span>{order.created_at}</span>
                            <span>•</span>
                            {order.fulfillment_type === "PICKUP" ? (
                              <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                                <Store className="w-3 h-3" />
                                {FULFILLMENT_LABELS.PICKUP}
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1">
                                <MapPin className="w-3 h-3" />
                                {order.city} — {order.address}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <span className="px-3 py-1 rounded-full bg-blue-50 text-[#0F2C6B] text-xs font-bold flex items-center gap-1">
                            <Truck className="w-3.5 h-3.5" />
                            {ORDER_STATUS_LABELS[order.order_status] ?? order.order_status}
                          </span>
                          <span
                            className={`px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1 ${
                              order.payment_status === "PAID"
                                ? "bg-emerald-100 text-emerald-700"
                                : order.payment_status === "FAILED"
                                ? "bg-rose-100 text-rose-700"
                                : "bg-orange-100 text-[#EA580C]"
                            }`}
                          >
                            <ShieldCheck className="w-3.5 h-3.5" />
                            {PAYMENT_STATUS_LABELS[order.payment_status] ??
                              order.payment_status}
                          </span>
                        </div>
                      </div>

                      <div className="space-y-2">
                        {order.items.map((item) => (
                          <div
                            key={item.id}
                            className="flex items-center justify-between text-xs bg-[#F4F6FA] rounded-xl px-3 py-2"
                          >
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-[#0B2447]">
                                {item.quantity}× {item.product_name}
                              </span>
                              <span className="text-slate-500">({item.variant})</span>
                            </div>
                            <span className="font-bold text-[#0B2447]">
                              {formatFcfa(item.line_total_fcfa)}
                            </span>
                          </div>
                        ))}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs">
                        <div className="flex items-center gap-2">
                          <span className="text-slate-500">
                            {PAYMENT_METHOD_LABELS[order.payment_method] ??
                              order.payment_method}
                          </span>
                          {order.payment_status !== "PAID" && (
                            <Link
                              href={`/paiement/${order.order_number}`}
                              className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#FF6B00] text-white font-bold"
                            >
                              <CreditCard className="w-3 h-3" />
                              Régler via FedaPay
                            </Link>
                          )}
                        </div>
                        <span className="text-base font-extrabold text-[#FF6B00]">
                          Total : {formatFcfa(order.total_fcfa)}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </main>

      <CartDrawer settings={settings} />
    </div>
  );
}
