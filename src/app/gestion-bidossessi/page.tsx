"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Shield,
  Package,
  Megaphone,
  ShoppingCart,
  Settings,
  Lock,
  Plus,
  Trash2,
  Edit3,
  Upload,
  CheckCircle2,
  AlertTriangle,
  LogOut,
  Database,
  Download,
  KeyRound,
  RefreshCw,
  Store,
  Truck,
  CreditCard,
  Activity,
  Image,
} from "lucide-react";
import {
  formatFcfa,
  ORDER_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
  type CampaignDTO,
  type CategoryDTO,
  type ProductDTO,
  type StoreSettingsDTO,
} from "@/lib/format";
import { secureFetch } from "@/lib/csrf-client";

interface AdminUser {
  id: number;
  fullName: string;
  email: string;
  role: "ADMIN";
}

interface AdminOverview {
  stats: {
    totalRevenue: number;
    totalOrders: number;
    pendingOrders: number;
    pickupOrders: number;
    deliveryOrders: number;
    clientCount: number;
    lowStockCount: number;
  };
  databaseInfo: {
    engine: string;
    file: string;
    sizeBytes: number;
    fedapayConfigured: boolean;
    fedapayEnv: "sandbox" | "live";
    webhookSecretConfigured: boolean;
  };
  categories: CategoryDTO[];
  products: ProductDTO[];
  orders: Array<{
    id: number;
    order_number: string;
    customer_name: string;
    customer_phone: string;
    city: string;
    address: string;
    fulfillment_type: "PICKUP" | "DELIVERY";
    pickup_code: string;
    payment_method: string;
    payment_status: "PENDING" | "PAID" | "FAILED";
    order_status: string;
    total_fcfa: number;
    fedapay_tx_id: string;
    promo_code: string;
    created_at: string;
    items: Array<{
      id: number;
      product_name: string;
      quantity: number;
      variant: string;
      line_total_fcfa: number;
    }>;
  }>;
  campaigns: CampaignDTO[];
  auditLogs: Array<{
    id: number;
    action: string;
    target_type: string;
    target_id: string;
    details_json: string;
    ip_hint: string;
    created_at: string;
    actor_email: string | null;
  }>;
  settings: StoreSettingsDTO;
}

type TabKey = "PRODUCTS" | "MARKETING" | "ORDERS" | "SETTINGS" | "SECURITY";

export default function AdminPortalPage() {
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [loadingData, setLoadingData] = useState(false);
  const [activeTab, setActiveTab] = useState<TabKey>("PRODUCTS");
  const [toast, setToast] = useState<{ text: string; type: "ok" | "err" } | null>(
    null
  );

  // Login state
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);

  // Product form state
  const [editingId, setEditingId] = useState<number | null>(null);
  const [pName, setPName] = useState("");
  const [pCategoryId, setPCategoryId] = useState<string>("");
  const [pNewCategory, setPNewCategory] = useState("");
  const [pPrice, setPPrice] = useState("15000");
  const [pStock, setPStock] = useState("20");
  const [pSku, setPSku] = useState("");
  const [pBadge, setPBadge] = useState("Arrivage");
  const [pVariants, setPVariants] = useState("Standard");
  const [pOrigin, setPOrigin] = useState("Import Direct Chine");
  const [pImageUrl, setPImageUrl] = useState("/images/prod-tech.jpg");
  const [pDescription, setPDescription] = useState("");
  const [pFeatured, setPFeatured] = useState(false);
  const [pActive, setPActive] = useState(true);
  const [uploadingImg, setUploadingImg] = useState(false);
  const [savingProduct, setSavingProduct] = useState(false);

  // Marketing campaign state
  const [cTitle, setCTitle] = useState("");
  const [cMessage, setCMessage] = useState("");
  const [cBadge, setCBadge] = useState("PROMO");
  const [cPromoCode, setCPromoCode] = useState("");
  const [cDiscount, setCDiscount] = useState("5");
  const [cPlacement, setCPlacement] = useState<"PROMO_STRIP" | "MARQUEE">(
    "PROMO_STRIP"
  );
  const [savingCampaign, setSavingCampaign] = useState(false);

  // Settings state
  const [sForm, setSForm] = useState<StoreSettingsDTO | null>(null);
  const [savingSettings, setSavingSettings] = useState(false);

  // Logo upload state
  const [uploadingLogo, setUploadingLogo] = useState(false);

  // Password change state
  const [curPwd, setCurPwd] = useState("");
  const [newPwd, setNewPwd] = useState("");
  const [savingPwd, setSavingPwd] = useState(false);

  const notify = (text: string, type: "ok" | "err" = "ok") => {
    setToast({ text, type });
    setTimeout(() => setToast(null), 3800);
  };

  const loadOverview = useCallback(async () => {
    setLoadingData(true);
    try {
      const res = await fetch("/api/admin/overview", {
        cache: "no-store",
        credentials: "same-origin",
      });
      if (res.ok) {
        const data = (await res.json()) as AdminOverview;
        setOverview(data);
        setSForm(data.settings);
        if (!pCategoryId && data.categories.length > 0) {
          setPCategoryId(String(data.categories[0].id));
        }
      } else if (res.status === 403) {
        setAdmin(null);
      }
    } finally {
      setLoadingData(false);
    }
  }, [pCategoryId]);

  const checkSession = useCallback(async () => {
    setCheckingAuth(true);
    try {
      const res = await fetch("/api/auth/admin-me", {
        cache: "no-store",
        credentials: "same-origin",
      });
      if (res.ok) {
        const d = (await res.json()) as { admin: AdminUser | null };
        setAdmin(d.admin);
        if (d.admin) {
          await loadOverview();
        }
      }
    } finally {
      setCheckingAuth(false);
    }
  }, [loadOverview]);

  useEffect(() => {
    checkSession();
  }, [checkSession]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");
    setLoggingIn(true);
    try {
      const res = await secureFetch("/api/auth/admin-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      const d = await res.json();
      if (!res.ok) {
        setLoginError(d.error ?? "Accès refusé.");
        return;
      }
      setAdmin(d.user);
      setLoginPassword("");
      await loadOverview();
      notify("Session Administrateur chiffrée ouverte.");
    } catch {
      setLoginError("Erreur réseau.");
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await secureFetch("/api/auth/logout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ scope: "ADMIN" }),
    });
    setAdmin(null);
    setOverview(null);
    notify("Déconnexion Admin effectuée.");
  };

  const resetProductForm = () => {
    setEditingId(null);
    setPName("");
    setPNewCategory("");
    setPPrice("15000");
    setPStock("20");
    setPSku("");
    setPBadge("Arrivage");
    setPVariants("Standard");
    setPOrigin("Import Direct Chine");
    setPImageUrl("/images/prod-tech.jpg");
    setPDescription("");
    setPFeatured(false);
    setPActive(true);
  };

  const startEditProduct = (p: ProductDTO) => {
    setEditingId(p.id);
    setPName(p.name);
    setPCategoryId(String(p.categoryId));
    setPNewCategory("");
    setPPrice(String(p.retailPrice));
    setPStock(String(p.stock));
    setPSku(p.sku);
    setPBadge(p.badge);
    setPVariants(p.variants.join(", ") || "Standard");
    setPOrigin(p.originTag);
    setPImageUrl(p.imageUrl);
    setPDescription(p.description);
    setPFeatured(p.isFeatured);
    setPActive(p.isActive);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImg(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await secureFetch("/api/admin/upload", {
        method: "POST",
        body: fd,
      });
      const d = await res.json();
      if (!res.ok) {
        notify(d.error ?? "Upload refusé", "err");
        return;
      }
      setPImageUrl(d.url);
      notify("Image validée (magic-bytes) et importée.");
    } finally {
      setUploadingImg(false);
    }
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingLogo(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await secureFetch("/api/admin/upload", {
        method: "POST",
        body: fd,
      });
      const d = await res.json();
      if (!res.ok) {
        notify(d.error ?? "Upload logo refusé", "err");
        return;
      }
      setSForm({ ...sForm!, storeLogo: d.url });
      notify("Logo de la boutique mis à jour.");
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProduct(true);
    try {
      const payload = {
        categoryId: pNewCategory.trim() ? undefined : Number(pCategoryId),
        newCategoryName: pNewCategory.trim() || undefined,
        name: pName,
        sku: pSku.trim() || undefined,
        description: pDescription,
        retailPrice: Number(pPrice),
        stock: Number(pStock),
        imageUrl: pImageUrl,
        variants: pVariants
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        badge: pBadge,
        isFeatured: pFeatured,
        isActive: pActive,
        originTag: pOrigin,
      };

      const url = editingId
        ? `/api/admin/products/${editingId}`
        : "/api/admin/products";
      const method = editingId ? "PATCH" : "POST";

      const res = await secureFetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const d = await res.json();
      if (!res.ok) {
        notify(d.error ?? "Erreur enregistrement produit", "err");
        return;
      }
      notify(editingId ? "Article mis à jour !" : "Nouvel article ajouté !");
      resetProductForm();
      await loadOverview();
    } finally {
      setSavingProduct(false);
    }
  };

  const handleDeleteProduct = async (id: number) => {
    const res = await secureFetch(`/api/admin/products/${id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      const d = await res.json();
      notify(
        d.archived
          ? "Article archivé (commandes liées conservées)."
          : "Article supprimé définitivement."
      );
      await loadOverview();
    } else {
      notify("Erreur suppression article", "err");
    }
  };

  const handleCreateCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingCampaign(true);
    try {
      const res = await secureFetch("/api/admin/campaigns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: cTitle,
          message: cMessage,
          badgeText: cBadge,
          promoCode: cPromoCode,
          discountPercent: Number(cDiscount),
          placement: cPlacement,
          isActive: true,
        }),
      });
      const d = await res.json();
      if (!res.ok) {
        notify(d.error ?? "Erreur campagne", "err");
        return;
      }
      setCTitle("");
      setCMessage("");
      setCPromoCode("");
      notify("Annonce marketing publiée sur la boutique !");
      await loadOverview();
    } finally {
      setSavingCampaign(false);
    }
  };

  const handleToggleCampaign = async (id: number, isActive: boolean) => {
    const res = await secureFetch("/api/admin/campaigns", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, isActive: !isActive }),
    });
    if (res.ok) {
      await loadOverview();
    }
  };

  const handleDeleteCampaign = async (id: number) => {
    const res = await secureFetch(`/api/admin/campaigns?id=${id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      notify("Annonce supprimée.");
      await loadOverview();
    }
  };

  const handleUpdateOrder = async (
    orderId: number,
    orderStatus: string,
    paymentStatus: string
  ) => {
    const res = await secureFetch(`/api/admin/orders/${orderId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderStatus, paymentStatus }),
    });
    if (res.ok) {
      notify("Statut commande mis à jour.");
      await loadOverview();
    } else {
      notify("Erreur mise à jour commande", "err");
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sForm) return;
    setSavingSettings(true);
    try {
      const res = await secureFetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...sForm,
          cotonouDeliveryFee: Number(sForm.cotonouDeliveryFee),
          otherCitiesDeliveryFee: Number(sForm.otherCitiesDeliveryFee),
          freeDeliveryThreshold: Number(sForm.freeDeliveryThreshold),
        }),
      });
      const d = await res.json();
      if (!res.ok) {
        notify(d.error ?? "Erreur paramètres", "err");
        return;
      }
      notify("Paramètres boutique & livraison enregistrés !");
      await loadOverview();
    } finally {
      setSavingSettings(false);
    }
  };

  const handleChangeAdminPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPwd(true);
    try {
      const res = await secureFetch("/api/auth/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scope: "ADMIN",
          currentPassword: curPwd,
          newPassword: newPwd,
        }),
      });
      const d = await res.json();
      if (!res.ok) {
        notify(d.error ?? "Erreur changement mot de passe", "err");
        return;
      }
      setCurPwd("");
      setNewPwd("");
      notify("Mot de passe Admin modifié et anciennes sessions révoquées.");
    } finally {
      setSavingPwd(false);
    }
  };

  const handleRevokeAdminSessions = async () => {
    const res = await secureFetch("/api/auth/sessions/revoke", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ scope: "ADMIN" }),
    });
    if (res.ok) {
      notify("Toutes les autres sessions Administrateur ont été fermées.");
    }
  };

  if (checkingAuth) {
    return (
      <div className="min-h-screen bg-[#061430] text-white flex items-center justify-center p-6">
        <div className="text-center space-y-2">
          <Shield className="w-10 h-10 text-[#FF6B00] mx-auto animate-pulse" />
          <p className="text-sm font-semibold text-blue-100">
            Vérification du périmètre Administrateur BIDOSSESSI…
          </p>
        </div>
      </div>
    );
  }

  if (!admin) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#061430] via-[#0F2C6B] to-[#1D4ED8] flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white rounded-[28px] shadow-2xl p-6 sm:p-8 space-y-6">
          <div className="text-center space-y-2">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-[#081A3B] text-[#FF6B00] flex items-center justify-center shadow-lg">
              <Shield className="w-7 h-7" />
            </div>
            <span className="inline-block px-3 py-0.5 rounded-full bg-orange-100 text-[#EA580C] text-[11px] font-extrabold">
              LIEN PRIVÉ ENTREPRISE — NON PUBLIC
            </span>
            <h1 className="font-display text-2xl font-extrabold text-[#0B2447]">
              Console Direction BIDOSSESSI
            </h1>
            <p className="text-xs text-slate-500">
              Authentification Administrateur isolée (cookie `Strict` 8h +
              protection CSRF &amp; anti-brute-force).
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                E-mail Administrateur
              </label>
              <input
                type="email"
                required
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="admin@bidossessi.bj"
                className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#0F2C6B]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Mot de passe Direction
              </label>
              <input
                type="password"
                required
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#0F2C6B]"
              />
            </div>

            {loginError && (
              <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs font-semibold text-rose-700">
                {loginError}
              </div>
            )}

            <button
              type="submit"
              disabled={loggingIn}
              className="w-full py-3.5 rounded-2xl bg-[#FF6B00] hover:bg-[#EA580C] text-white font-extrabold text-sm shadow-lg shadow-orange-600/25 flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <Lock className="w-4 h-4" />
              <span>{loggingIn ? "Vérification..." : "Ouvrir l'Administration"}</span>
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F4F6FA] flex flex-col">
      {/* Header Admin strictement dédié */}
      <header className="sticky top-0 z-40 bg-gradient-to-r from-[#061430] via-[#0F2C6B] to-[#1D4ED8] text-white shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FF6B00] text-white flex items-center justify-center shadow-md">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <div className="font-display font-extrabold text-base leading-tight">
                BIDOSSESSI — Gestion Privée
              </div>
              <div className="text-[11px] text-blue-100">
                Connecté : {admin.email}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadOverview}
              className="px-3 py-2 rounded-xl bg-white/12 hover:bg-white/20 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingData ? "animate-spin" : ""}`} />
              <span className="hidden sm:inline">Actualiser</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="px-3.5 py-2 rounded-xl bg-[#FF6B00] hover:bg-[#EA580C] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Déconnexion</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* KPIs */}
        {overview && (
          <section className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs">
              <div className="text-[11px] font-semibold text-slate-500">
                Chiffre d&apos;affaires
              </div>
              <div className="font-display text-lg sm:text-xl font-extrabold text-[#0F2C6B] mt-1">
                {formatFcfa(overview.stats.totalRevenue)}
              </div>
            </div>
            <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs">
              <div className="text-[11px] font-semibold text-slate-500">
                Commandes ({overview.stats.pendingOrders} en attente)
              </div>
              <div className="font-display text-lg sm:text-xl font-extrabold text-[#FF6B00] mt-1">
                {overview.stats.totalOrders}
              </div>
            </div>
            <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs">
              <div className="text-[11px] font-semibold text-slate-500">
                Retraits Hounsa / Livreurs
              </div>
              <div className="font-display text-lg sm:text-xl font-extrabold text-emerald-700 mt-1">
                {overview.stats.pickupOrders} / {overview.stats.deliveryOrders}
              </div>
            </div>
            <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs">
              <div className="text-[11px] font-semibold text-slate-500">
                Clients enregistrés
              </div>
              <div className="font-display text-lg sm:text-xl font-extrabold text-[#0B2447] mt-1">
                {overview.stats.clientCount}
              </div>
            </div>
            <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs col-span-2 lg:col-span-1">
              <div className="text-[11px] font-semibold text-slate-500">
                Passerelle FedaPay
              </div>
              <div
                className={`text-xs font-extrabold mt-1.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-full ${
                  overview.databaseInfo.fedapayConfigured
                    ? "bg-emerald-100 text-emerald-700"
                    : "bg-amber-100 text-amber-800"
                }`}
              >
                {overview.databaseInfo.fedapayConfigured
                  ? `Active (${overview.databaseInfo.fedapayEnv})`
                  : "Clé API à insérer (.env.local)"}
              </div>
            </div>
          </section>
        )}

        {/* Barre d'onglets (flex-wrap pour éviter tout débordement à 1280px) */}
        <div className="bg-white rounded-2xl p-2 border border-slate-200/80 shadow-xs flex flex-wrap gap-2">
          {(
            [
              ["PRODUCTS", "Articles & Prix", Package],
              ["MARKETING", "Marketing & Annonces", Megaphone],
              ["ORDERS", "Commandes & Retraits", ShoppingCart],
              ["SETTINGS", "FedaPay & Livraison", Settings],
              ["SECURITY", "Sécurité & Audit", Lock],
            ] as const
          ).map(([key, label, Icon]) => (
            <button
              key={key}
              type="button"
              onClick={() => setActiveTab(key)}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition cursor-pointer ${
                activeTab === key
                  ? "bg-[#0F2C6B] text-white shadow-sm"
                  : "bg-[#F4F6FA] text-slate-700 hover:bg-slate-200"
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {/* TAB 1 : ARTICLES & PRIX */}
        {activeTab === "PRODUCTS" && overview && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form
              onSubmit={handleSaveProduct}
              className="lg:col-span-5 bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/80 shadow-xs space-y-4 h-fit"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display font-extrabold text-base text-[#0B2447]">
                  {editingId ? "Modifier l'article" : "Ajouter un article"}
                </h2>
                {editingId && (
                  <button
                    type="button"
                    onClick={resetProductForm}
                    className="text-xs font-bold text-[#FF6B00] cursor-pointer"
                  >
                    + Nouveau
                  </button>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Nom de l&apos;article
                </label>
                <input
                  required
                  value={pName}
                  onChange={(e) => setPName(e.target.value)}
                  placeholder="Ex: Blender Multifonction Inox"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Catégorie existante
                  </label>
                  <select
                    value={pCategoryId}
                    onChange={(e) => setPCategoryId(e.target.value)}
                    disabled={Boolean(pNewCategory.trim())}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
                  >
                    {overview.categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Ou nouvelle catégorie
                  </label>
                  <input
                    value={pNewCategory}
                    onChange={(e) => setPNewCategory(e.target.value)}
                    placeholder="Ex: Cuisine Pro"
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Prix unitaire (FCFA)
                  </label>
                  <input
                    type="number"
                    min={100}
                    required
                    value={pPrice}
                    onChange={(e) => setPPrice(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Stock disponible
                  </label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={pStock}
                    onChange={(e) => setPStock(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Badge promo
                  </label>
                  <input
                    value={pBadge}
                    onChange={(e) => setPBadge(e.target.value)}
                    placeholder="Arrivage Chine"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Variantes (virgules)
                  </label>
                  <input
                    value={pVariants}
                    onChange={(e) => setPVariants(e.target.value)}
                    placeholder="Noir, Bleu, Or"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Photo produit (locale sécurisée)
                </label>
                <div className="flex gap-2 items-center">
                  <input
                    required
                    value={pImageUrl}
                    onChange={(e) => setPImageUrl(e.target.value)}
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono"
                  />
                  <label className="px-3 py-2 rounded-xl bg-[#0F2C6B] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploadingImg ? "..." : "Importer"}</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleImageUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Description complète
                </label>
                <textarea
                  required
                  rows={3}
                  value={pDescription}
                  onChange={(e) => setPDescription(e.target.value)}
                  placeholder="Caractéristiques, garantie, qualité..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <div className="flex items-center gap-5 text-xs font-semibold text-slate-700">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={pFeatured}
                    onChange={(e) => setPFeatured(e.target.checked)}
                    className="accent-[#FF6B00]"
                  />
                  Afficher en vedette (Hero)
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={pActive}
                    onChange={(e) => setPActive(e.target.checked)}
                    className="accent-[#0F2C6B]"
                  />
                  Visible boutique
                </label>
              </div>

              <button
                type="submit"
                disabled={savingProduct}
                className="w-full py-3 rounded-2xl bg-[#FF6B00] hover:bg-[#EA580C] text-white text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                {savingProduct
                  ? "Enregistrement..."
                  : editingId
                  ? "Enregistrer les modifications"
                  : "Publier l'article"}
              </button>
            </form>

            <div className="lg:col-span-7 space-y-3">
              <h2 className="font-display font-extrabold text-base text-[#0B2447]">
                Catalogue en base de données ({overview.products.length} articles)
              </h2>

              <div className="space-y-3">
                {overview.products.map((p) => (
                  <div
                    key={p.id}
                    className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs flex items-center gap-4"
                  >
                    <img
                      src={p.imageUrl}
                      alt={p.name}
                      className="w-16 h-16 rounded-xl object-cover bg-slate-100 shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="font-bold text-sm text-[#0B2447] truncate">
                          {p.name}
                        </h3>
                        {!p.isActive && (
                          <span className="px-2 py-0.5 rounded-full bg-slate-200 text-slate-600 text-[10px] font-bold">
                            Masqué
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500">
                        {p.categoryName} • SKU {p.sku}
                      </div>
                      <div className="flex items-center gap-3 mt-1 text-xs">
                        <span className="font-extrabold text-[#FF6B00]">
                          {formatFcfa(p.retailPrice)}
                        </span>
                        <span
                          className={`font-bold ${
                            p.stock <= 5 ? "text-rose-600" : "text-emerald-700"
                          }`}
                        >
                          Stock : {p.stock}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => startEditProduct(p)}
                        className="p-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-[#0F2C6B] cursor-pointer"
                        aria-label={`Modifier ${p.name}`}
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteProduct(p.id)}
                        className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 cursor-pointer"
                        aria-label={`Supprimer ${p.name}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2 : MARKETING & ANNONCES */}
        {activeTab === "MARKETING" && overview && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form
              onSubmit={handleCreateCampaign}
              className="lg:col-span-5 bg-white rounded-3xl p-6 border border-slate-200/80 space-y-4 h-fit"
            >
              <h2 className="font-display font-extrabold text-base text-[#0B2447]">
                Créer une annonce / code promo
              </h2>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Titre de l&apos;annonce
                </label>
                <input
                  required
                  value={cTitle}
                  onChange={(e) => setCTitle(e.target.value)}
                  placeholder="Ex: Grand Arrivage Container Canton"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Message client
                </label>
                <textarea
                  required
                  rows={2}
                  value={cMessage}
                  onChange={(e) => setCMessage(e.target.value)}
                  placeholder="Ex: -10% avec le code CANTON10 avant dimanche."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Badge
                  </label>
                  <input
                    value={cBadge}
                    onChange={(e) => setCBadge(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Emplacement
                  </label>
                  <select
                    value={cPlacement}
                    onChange={(e) =>
                      setCPlacement(e.target.value as "PROMO_STRIP" | "MARQUEE")
                    }
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
                  >
                    <option value="PROMO_STRIP">Bannière Orange Accueil</option>
                    <option value="MARQUEE">Bandeau défilant haut</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Code promo (optionnel)
                  </label>
                  <input
                    value={cPromoCode}
                    onChange={(e) => setCPromoCode(e.target.value.toUpperCase())}
                    placeholder="HOUNSA5"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono uppercase"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Réduction (%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={70}
                    value={cDiscount}
                    onChange={(e) => setCDiscount(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={savingCampaign}
                className="w-full py-3 rounded-2xl bg-[#FF6B00] hover:bg-[#EA580C] text-white text-sm font-extrabold cursor-pointer"
              >
                {savingCampaign ? "Publication..." : "Publier l'annonce"}
              </button>
            </form>

            <div className="lg:col-span-7 space-y-3">
              <h2 className="font-display font-extrabold text-base text-[#0B2447]">
                Annonces &amp; Codes Promo actifs ({overview.campaigns.length})
              </h2>
              {overview.campaigns.map((camp) => (
                <div
                  key={camp.id}
                  className="bg-white rounded-2xl p-4 border border-slate-200/80 flex items-center justify-between gap-4"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-orange-100 text-[#EA580C] text-[10px] font-extrabold">
                        {camp.badgeText}
                      </span>
                      <h3 className="font-bold text-sm text-[#0B2447]">
                        {camp.title}
                      </h3>
                      {camp.promoCode && (
                        <span className="px-2 py-0.5 rounded bg-blue-50 text-[#0F2C6B] font-mono text-xs font-bold">
                          {camp.promoCode} (-{camp.discountPercent}%)
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-600 mt-1">{camp.message}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleToggleCampaign(camp.id, camp.isActive)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                        camp.isActive
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-slate-200 text-slate-600"
                      }`}
                    >
                      {camp.isActive ? "Active" : "En pause"}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteCampaign(camp.id)}
                      className="p-2 rounded-xl bg-rose-50 text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3 : COMMANDES & RETRAITS */}
        {activeTab === "ORDERS" && overview && (
          <div className="space-y-4">
            <h2 className="font-display font-extrabold text-base text-[#0B2447]">
              Suivi des commandes clients &amp; Paiements FedaPay ({overview.orders.length})
            </h2>

            {overview.orders.length === 0 ? (
              <div className="bg-white rounded-3xl p-8 text-center text-sm text-slate-500 border border-slate-200">
                Aucune commande enregistrée pour le moment.
              </div>
            ) : (
              overview.orders.map((order) => (
                <div
                  key={order.id}
                  className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display font-extrabold text-sm text-[#0F2C6B]">
                          {order.order_number}
                        </span>
                        {order.pickup_code && (
                          <span className="px-2.5 py-0.5 rounded-full bg-emerald-600 text-white font-mono text-xs font-bold">
                            Code Retrait : {order.pickup_code}
                          </span>
                        )}
                        {order.fedapay_tx_id && (
                          <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-[#0F2C6B] font-mono text-[11px] font-bold">
                            FedaPay TX #{order.fedapay_tx_id}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-600 mt-1 flex flex-wrap items-center gap-2">
                        <span className="font-bold">{order.customer_name}</span>
                        <span>• {order.customer_phone}</span>
                        <span>•</span>
                        {order.fulfillment_type === "PICKUP" ? (
                          <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                            <Store className="w-3.5 h-3.5" /> Retrait Hounsa
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[#FF6B00] font-semibold">
                            <Truck className="w-3.5 h-3.5" /> Livreur : {order.city} —{" "}
                            {order.address}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="font-display text-lg font-extrabold text-[#FF6B00]">
                        {formatFcfa(order.total_fcfa)}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {order.created_at}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {order.items.map((it) => (
                      <span
                        key={it.id}
                        className="px-3 py-1 rounded-xl bg-[#F4F6FA] text-xs font-semibold text-slate-700"
                      >
                        {it.quantity}× {it.product_name} ({it.variant})
                      </span>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="font-semibold text-slate-600">
                        Statut FedaPay :
                      </label>
                      <select
                        value={order.payment_status}
                        onChange={(e) =>
                          handleUpdateOrder(
                            order.id,
                            order.order_status,
                            e.target.value
                          )
                        }
                        className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white font-bold"
                      >
                        {Object.entries(PAYMENT_STATUS_LABELS).map(([k, lbl]) => (
                          <option key={k} value={k}>
                            {lbl}
                          </option>
                        ))}
                      </select>

                      <label className="font-semibold text-slate-600 ml-2">
                        Avancement :
                      </label>
                      <select
                        value={order.order_status}
                        onChange={(e) =>
                          handleUpdateOrder(
                            order.id,
                            e.target.value,
                            order.payment_status
                          )
                        }
                        className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white font-bold"
                      >
                        {Object.entries(ORDER_STATUS_LABELS).map(([k, lbl]) => (
                          <option key={k} value={k}>
                            {lbl}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* TAB 4 : FEDAPAY & LIVRAISON */}
        {activeTab === "SETTINGS" && overview && sForm && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 bg-white rounded-3xl p-6 border border-slate-200/80 space-y-4 h-fit">
              <div className="flex items-center gap-2.5">
                <CreditCard className="w-5 h-5 text-[#FF6B00]" />
                <h2 className="font-display font-extrabold text-base text-[#0B2447]">
                  Passerelle Unique FedaPay (Serveur)
                </h2>
              </div>

              <div
                className={`rounded-2xl p-4 border text-xs space-y-1.5 ${
                  overview.databaseInfo.fedapayConfigured
                    ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                    : "bg-amber-50 border-amber-200 text-amber-900"
                }`}
              >
                <div className="font-extrabold flex items-center gap-1.5">
                  {overview.databaseInfo.fedapayConfigured ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-amber-600" />
                  )}
                  <span>
                    {overview.databaseInfo.fedapayConfigured
                      ? `Clé API FedaPay active (${overview.databaseInfo.fedapayEnv})`
                      : "Clé API FedaPay non encore renseignée"}
                  </span>
                </div>
                <p className="leading-relaxed">
                  Par sécurité absolue, aucune clé secrète FedaPay n&apos;est
                  stockée en base ou envoyée au navigateur. Renseignez vos clés
                  strictement dans le fichier serveur <code>.env.local</code> :
                </p>
                <ul className="list-disc pl-4 font-mono text-[11px] space-y-0.5 pt-1">
                  <li>FEDAPAY_ENV=sandbox (ou live)</li>
                  <li>FEDAPAY_SECRET_KEY=sk_sandbox_... / sk_live_...</li>
                  <li>
                    FEDAPAY_WEBHOOK_SECRET={" "}
                    {overview.databaseInfo.webhookSecretConfigured
                      ? "Configuré (HMAC-SHA256 actif)"
                      : "À définir"}
                  </li>
                </ul>
              </div>
            </div>

            <form
              onSubmit={handleSaveSettings}
              className="lg:col-span-7 bg-white rounded-3xl p-6 border border-slate-200/80 space-y-4"
            >
              <h2 className="font-display font-extrabold text-base text-[#0B2447]">
                Identité Boutique &amp; Tarifs Livreur
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Nom de l&apos;entreprise
                  </label>
                  <input
                    required
                    value={sForm.storeName}
                    onChange={(e) =>
                      setSForm({ ...sForm, storeName: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    WhatsApp Service Client
                  </label>
                  <input
                    required
                    value={sForm.whatsappNumber}
                    onChange={(e) =>
                      setSForm({ ...sForm, whatsappNumber: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Adresse Boutique (Porto-Novo)
                </label>
                <input
                  required
                  value={sForm.addressCotonou}
                  onChange={(e) =>
                    setSForm({ ...sForm, addressCotonou: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Slogan d&apos;accueil
                </label>
                <input
                  required
                  value={sForm.slogan}
                  onChange={(e) => setSForm({ ...sForm, slogan: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Bandeau défilant principal
                </label>
                <input
                  required
                  value={sForm.announcementText}
                  onChange={(e) =>
                    setSForm({ ...sForm, announcementText: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <div className="flex gap-2 items-center">
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Logo de la boutique (NavBar)
                </label>
                <div className="flex gap-2 items-center">
                  <input
                    required
                    value={sForm.storeLogo ?? ""}
                    onChange={(e) =>
                      setSForm({ ...sForm, storeLogo: e.target.value })
                    }
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono"
                  />
                  <label
                    className="px-3 py-2 rounded-xl bg-[#0F2C6B] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploadingLogo ? "..." : "Importer"}</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleLogoUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              {sForm.storeLogo ? (
                <div className="mt-2 flex items-center gap-3">
                  <img
                    src={sForm.storeLogo}
                    alt="Aperçu logo boutique"
                    className="w-12 h-12 rounded-xl object-cover border border-slate-200 bg-white"
                  />
                  <span className="text-xs text-slate-500">
                    Aperçu du logo dans la barre de navigation
                  </span>
                </div>
              ) : null}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Livreur Porto-Novo (FCFA)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={sForm.cotonouDeliveryFee}
                    onChange={(e) =>
                      setSForm({
                        ...sForm,
                        cotonouDeliveryFee: Number(e.target.value),
                      })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Cotonou &amp; Autres villes
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={sForm.otherCitiesDeliveryFee}
                    onChange={(e) =>
                      setSForm({
                        ...sForm,
                        otherCitiesDeliveryFee: Number(e.target.value),
                      })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Livraison gratuite dès
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={sForm.freeDeliveryThreshold}
                    onChange={(e) =>
                      setSForm({
                        ...sForm,
                        freeDeliveryThreshold: Number(e.target.value),
                      })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={savingSettings}
                className="px-6 py-3 rounded-2xl bg-[#0F2C6B] hover:bg-[#FF6B00] text-white text-sm font-extrabold transition cursor-pointer"
              >
                {savingSettings ? "Enregistrement..." : "Sauvegarder les paramètres"}
              </button>
            </form>
          </div>
        )}

        {/* TAB 5 : SÉCURITÉ & AUDIT */}
        {activeTab === "SECURITY" && overview && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 space-y-5">
              <div className="bg-white rounded-3xl p-6 border border-slate-200/80 space-y-3">
                <h2 className="font-display font-extrabold text-base text-[#0B2447] flex items-center gap-2">
                  <Database className="w-4 h-4 text-[#FF6B00]" />
                  Base de données &amp; Sauvegarde
                </h2>
                <div className="text-xs text-slate-600 space-y-1 bg-[#F4F6FA] p-4 rounded-2xl">
                  <div>
                    <strong>Moteur :</strong> {overview.databaseInfo.engine}
                  </div>
                  <div>
                    <strong>Emplacement :</strong> {overview.databaseInfo.file}
                  </div>
                  <div>
                    <strong>Taille :</strong>{" "}
                    {(overview.databaseInfo.sizeBytes / 1024).toFixed(1)} Ko
                  </div>
                </div>
                <a
                  href="/api/admin/backup"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-[#0F2C6B] hover:bg-[#081A3B] text-white text-xs font-bold transition"
                >
                  <Download className="w-4 h-4" />
                  Exporter sauvegarde JSON chiffrée
                </a>
              </div>

              <form
                onSubmit={handleChangeAdminPassword}
                className="bg-white rounded-3xl p-6 border border-slate-200/80 space-y-3.5"
              >
                <h2 className="font-display font-extrabold text-base text-[#0B2447] flex items-center gap-2">
                  <KeyRound className="w-4 h-4 text-[#FF6B00]" />
                  Mot de passe Direction &amp; Sessions
                </h2>
                <input
                  type="password"
                  required
                  value={curPwd}
                  onChange={(e) => setCurPwd(e.target.value)}
                  placeholder="Mot de passe Admin actuel"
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
                <div className="flex flex-wrap gap-2">
                  <button
                    type="submit"
                    disabled={savingPwd}
                    className="flex-1 py-2.5 rounded-2xl bg-[#FF6B00] hover:bg-[#EA580C] text-white text-xs font-bold cursor-pointer"
                  >
                    {savingPwd ? "Mise à jour..." : "Changer le mot de passe"}
                  </button>
                  <button
                    type="button"
                    onClick={handleRevokeAdminSessions}
                    className="px-4 py-2.5 rounded-2xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold cursor-pointer"
                  >
                    Révoquer autres sessions
                  </button>
                </div>
              </form>
            </div>

            <div className="lg:col-span-7 bg-white rounded-3xl p-6 border border-slate-200/80 space-y-3">
              <h2 className="font-display font-extrabold text-base text-[#0B2447] flex items-center gap-2">
                <Activity className="w-4 h-4 text-[#FF6B00]" />
                Journal d&apos;Audit Sécurité (50 derniers événements)
              </h2>
              <div className="max-h-[480px] overflow-y-auto space-y-2 pr-1">
                {overview.auditLogs.map((log) => (
                  <div
                    key={log.id}
                    className="rounded-2xl bg-[#F4F6FA] px-4 py-2.5 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-1"
                  >
                    <div>
                      <span className="font-mono font-extrabold text-[#0F2C6B]">
                        {log.action}
                      </span>
                      {log.actor_email && (
                        <span className="text-slate-500 ml-2">
                          par {log.actor_email}
                        </span>
                      )}
                      {log.target_id && (
                        <span className="text-slate-500 ml-2">
                          ({log.target_type} #{log.target_id})
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] text-slate-400 font-mono">
                      {log.created_at} • {log.ip_hint}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>

      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-[90] px-4 py-3 rounded-2xl text-xs font-bold text-white shadow-xl ${
            toast.type === "err" ? "bg-rose-600" : "bg-emerald-600"
          }`}
        >
          {toast.text}
        </div>
      )}
    </div>
  );
}
