"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  ShieldCheck,
  Store,
  Truck,
  CheckCircle2,
  Clock,
  Lock,
  ArrowLeft,
  ExternalLink,
  RefreshCw,
  AlertTriangle,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import {
  formatFcfa,
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
} from "@/lib/format";

interface PaymentOrderData {
  order: {
    orderNumber: string;
    customerName: string;
    customerPhone: string;
    city: string;
    address: string;
    fulfillmentType: "PICKUP" | "DELIVERY";
    pickupCode: string;
    paymentMethod: "FEDAPAY";
    paymentStatus: "PENDING" | "PAID" | "FAILED";
    orderStatus: string;
    subtotalFcfa: number;
    deliveryFeeFcfa: number;
    discountFcfa: number;
    totalFcfa: number;
    paymentReference: string;
    fedapayTxId: string;
    paymentCheckoutUrl: string;
    promoCode: string;
    createdAt: string;
    items: Array<{
      id: number;
      product_name: string;
      unit_price_fcfa: number;
      quantity: number;
      variant: string;
      line_total_fcfa: number;
    }>;
  };
  store: {
    storeName: string;
    whatsappNumber: string;
    addressCotonou: string;
  };
}

function PaiementOrderContent() {
  const params = useParams<{ orderNumber: string }>();

  const [data, setData] = useState<PaymentOrderData | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  const loadOrder = useCallback(async () => {
    setLoading(true);
    setErr("");
    try {
      const res = await fetch(
        `/api/orders/${encodeURIComponent(params.orderNumber)}`,
        { cache: "no-store", credentials: "same-origin" }
      );
      const d = await res.json();
      if (!res.ok) {
        setErr(
          d.error ??
            "Connectez-vous au compte client propriétaire de cette commande pour la consulter."
        );
        return;
      }
      setData(d);
    } catch {
      setErr("Erreur réseau.");
    } finally {
      setLoading(false);
    }
  }, [params.orderNumber]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F6FA]">
      <Navbar storeName={data?.store.storeName ?? "BIDOSSESSI"} />

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-8 pb-24 space-y-5">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F2C6B] hover:text-[#FF6B00]"
        >
          <ArrowLeft className="w-4 h-4" />
          Retour à la boutique
        </Link>

        {loading ? (
          <div className="bg-white rounded-3xl p-10 text-center text-sm text-slate-500">
            Vérification sécurisée de votre transaction FedaPay…
          </div>
        ) : err || !data ? (
          <div className="bg-white rounded-3xl p-8 text-center border border-rose-200 space-y-3">
            <AlertTriangle className="w-10 h-10 text-rose-500 mx-auto" />
            <p className="font-bold text-rose-700">{err || "Accès refusé"}</p>
            <Link
              href="/compte"
              className="inline-block px-5 py-2.5 rounded-full bg-[#0F2C6B] text-white text-xs font-bold"
            >
              Me connecter à mon Espace Client
            </Link>
          </div>
        ) : (
          <div className="bg-white rounded-[28px] border border-slate-200/90 shadow-xl shadow-blue-950/5 overflow-hidden">
            <div className="bg-gradient-to-r from-[#081A3B] via-[#0F2C6B] to-[#1D4ED8] text-white p-6 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-xs font-bold">
                  <Lock className="w-3.5 h-3.5 text-emerald-300" />
                  Paiement FedaPay Vérifié
                </span>
                <span className="font-mono text-xs bg-white/15 px-3 py-1 rounded-full">
                  {data.order.orderNumber}
                </span>
              </div>

              <div className="pt-2 flex items-baseline justify-between flex-wrap gap-2">
                <div>
                  <div className="text-xs text-blue-100">Montant certifié</div>
                  <div className="font-display text-3xl sm:text-4xl font-extrabold text-[#FF8C38]">
                    {formatFcfa(data.order.totalFcfa)}
                  </div>
                </div>
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold ${
                    data.order.paymentStatus === "PAID"
                      ? "bg-emerald-500 text-white"
                      : data.order.paymentStatus === "FAILED"
                      ? "bg-rose-500 text-white"
                      : "bg-[#FF6B00] text-white"
                  }`}
                >
                  {data.order.paymentStatus === "PAID" ? (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  ) : (
                    <Clock className="w-3.5 h-3.5" />
                  )}
                  {PAYMENT_STATUS_LABELS[data.order.paymentStatus] ??
                    data.order.paymentStatus}
                </span>
              </div>
            </div>

            <div className="p-6 space-y-5">
              {/* Mode Retrait Boutique ou Livraison */}
              <div
                className={`rounded-2xl p-4 border flex items-start gap-3 ${
                  data.order.fulfillmentType === "PICKUP"
                    ? "bg-emerald-50/70 border-emerald-200"
                    : "bg-blue-50/70 border-blue-200"
                }`}
              >
                {data.order.fulfillmentType === "PICKUP" ? (
                  <Store className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                ) : (
                  <Truck className="w-5 h-5 text-[#0F2C6B] shrink-0 mt-0.5" />
                )}
                <div className="flex-1 text-xs space-y-1">
                  <div className="font-extrabold text-[#0B2447] flex flex-wrap items-center justify-between gap-2">
                    <span>
                      {data.order.fulfillmentType === "PICKUP"
                        ? "Retrait prioritaire en boutique (0 FCFA — Sans file d'attente)"
                        : `Livraison par livreur (${data.order.city})`}
                    </span>
                    {data.order.pickupCode && (
                      <span className="px-3 py-1 rounded-full bg-emerald-600 text-white font-mono text-xs font-extrabold">
                        Code Retrait : {data.order.pickupCode}
                      </span>
                    )}
                  </div>
                  <p className="text-slate-600">{data.order.address}</p>
                </div>
              </div>

              {/* Bouton FedaPay si toujours PENDING */}
              {data.order.paymentStatus !== "PAID" ? (
                <div className="rounded-3xl bg-[#F4F6FA] border border-slate-200 p-5 space-y-3">
                  <h2 className="font-display font-extrabold text-base text-[#0B2447]">
                    Finaliser votre règlement sur FedaPay
                  </h2>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Cliquez sur le bouton ci-dessous pour ouvrir la page sécurisée
                    FedaPay et payer via MTN Mobile Money, Moov Money, Celtiis
                    Cash ou Carte bancaire. La confirmation est automatique via
                    webhook signé HMAC.
                  </p>
                  <div className="flex flex-wrap gap-2.5">
                    {data.order.paymentCheckoutUrl && (
                      <a
                        href={data.order.paymentCheckoutUrl}
                        className="btn-shimmer inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl bg-[#FF6B00] hover:bg-[#EA580C] text-white font-extrabold text-sm shadow-lg shadow-orange-600/25 transition"
                      >
                        <span>Payer sur FedaPay ({formatFcfa(data.order.totalFcfa)})</span>
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={loadOrder}
                      className="inline-flex items-center gap-1.5 px-4 py-3.5 rounded-2xl bg-white border border-slate-200 text-[#0B2447] text-xs font-bold hover:bg-slate-50 cursor-pointer"
                    >
                      <RefreshCw className="w-4 h-4" />
                      Actualiser le statut
                    </button>
                  </div>
                </div>
              ) : (
                <div className="rounded-3xl bg-emerald-50 border border-emerald-200 p-5 flex items-center gap-3 text-emerald-900">
                  <CheckCircle2 className="w-7 h-7 text-emerald-600 shrink-0" />
                  <div className="text-xs space-y-0.5">
                    <div className="font-extrabold text-sm">
                      Paiement confirmé par FedaPay !
                    </div>
                    <p>
                      {data.order.fulfillmentType === "PICKUP"
                        ? `Présentez le code ${data.order.pickupCode} à notre boutique de Hounsa (Porto-Novo).`
                        : "Votre colis est en préparation pour expédition par notre livreur."}
                    </p>
                  </div>
                </div>
              )}

              {/* Récapitulatif ticket */}
              <div className="ticket-divider pt-4 space-y-2 text-xs">
                <div className="flex justify-between font-bold text-[#0B2447]">
                  <span>Articles commandés</span>
                  <span>
                    Statut :{" "}
                    {ORDER_STATUS_LABELS[data.order.orderStatus] ??
                      data.order.orderStatus}
                  </span>
                </div>
                {data.order.items.map((it) => (
                  <div
                    key={it.id}
                    className="flex justify-between bg-[#F4F6FA] px-3 py-2 rounded-xl"
                  >
                    <span>
                      {it.quantity}× {it.product_name}{" "}
                      <span className="text-slate-500">({it.variant})</span>
                    </span>
                    <span className="font-bold">
                      {formatFcfa(it.line_total_fcfa)}
                    </span>
                  </div>
                ))}
                <div className="flex justify-between pt-2 text-slate-600">
                  <span>Sous-total</span>
                  <span>{formatFcfa(data.order.subtotalFcfa)}</span>
                </div>
                {data.order.discountFcfa > 0 && (
                  <div className="flex justify-between text-emerald-700 font-semibold">
                    <span>Code promo ({data.order.promoCode})</span>
                    <span>-{formatFcfa(data.order.discountFcfa)}</span>
                  </div>
                )}
                <div className="flex justify-between text-slate-600">
                  <span>
                    {data.order.fulfillmentType === "PICKUP"
                      ? "Retrait boutique Hounsa"
                      : "Frais de livraison (livreur)"}
                  </span>
                  <span>
                    {data.order.deliveryFeeFcfa === 0
                      ? "0 FCFA (Gratuit)"
                      : formatFcfa(data.order.deliveryFeeFcfa)}
                  </span>
                </div>
                <div className="flex justify-between text-base font-extrabold text-[#0B2447] pt-1 border-t border-slate-100">
                  <span>Total</span>
                  <span className="text-[#FF6B00]">
                    {formatFcfa(data.order.totalFcfa)}
                  </span>
                </div>
                <div className="flex justify-between text-[11px] text-slate-500 pt-1">
                  <span>Passerelle</span>
                  <span>
                    {PAYMENT_METHOD_LABELS[data.order.paymentMethod] ?? "FedaPay"}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 text-xs">
                <Link
                  href="/compte"
                  className="font-bold text-[#0F2C6B] hover:underline flex items-center gap-1"
                >
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  Voir dans mon Espace Client
                </Link>
                <span className="text-slate-500">
                  WhatsApp : {data.store.whatsappNumber}
                </span>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default function PaiementOrderPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#F4F6FA] text-sm text-slate-500">
          Chargement sécurisé du paiement…
        </div>
      }
    >
      <PaiementOrderContent />
    </Suspense>
  );
}
