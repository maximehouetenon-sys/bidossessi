"use client";

import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  FileText,
  Lock,
  ShieldCheck,
} from "lucide-react";

export interface LegalSection {
  id: string;
  title: string;
  body: React.ReactNode;
}

interface LegalPageProps {
  kicker: string;
  title: string;
  subtitle: string;
  updated: string;
  children: React.ReactNode;
}

export function LegalShell({
  kicker,
  title,
  subtitle,
  updated,
  children,
}: LegalPageProps) {
  return (
    <div className="min-h-screen bg-[#F4F6FA] text-slate-900">
      {/* Bandeau haut */}
      <div className="border-b border-slate-200/80 bg-white/80 backdrop-blur-sm sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-2.5">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-extrabold text-[#0B2447] hover:text-[#FF6B00] transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Retour à la boutique</span>
          </Link>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
            <Lock className="w-3.5 h-3.5 text-emerald-700" />
            <span>Page publique — protégée par HTTPS</span>
          </div>
        </div>
      </div>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
        <div className="grid grid-cols-1 lg:grid-cols-[240px_minmax(0,1fr)] gap-8 lg:gap-12">
          {/* Sommaire */}
          <aside className="hidden lg:block">
            <div className="sticky top-24 rounded-3xl bg-white border border-slate-200/80 p-5 shadow-xs">
              <div className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-wider text-[#FF6B00]">
                <FileText className="w-3.5 h-3.5" />
                Sommaire
              </div>
              <nav className="mt-3.5 space-y-1.5 text-[13px]">
                {[
                  ["confidentialite", "Confidentialité"],
                  ["cgv", "Conditions générales de vente"],
                  ["mentions-legales", "Mentions légales"],
                  ["cookies", "Cookies"],
                ].map(([href, label]) => (
                  <a
                    key={href}
                    href={`/${href}#document`}
                    className="block rounded-xl px-3 py-2 text-slate-600 hover:bg-[#F4F6FA] hover:text-[#0B2447] transition"
                  >
                    {label}
                  </a>
                ))}
              </nav>

              <div className="mt-5 rounded-2xl bg-[#081A3B] p-4 text-white">
                <div className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-wider text-[#FF8C38]">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Vos droits
                </div>
                <p className="mt-2 text-[12px] leading-relaxed text-blue-100/90">
                  Vous pouvez demander l&apos;accès, la mise à jour, la rectification
                  ou l&apos;effacement de vos données personnelles à tout moment.
                </p>
                <a
                  href="mailto:contact@bidossessi.bj"
                  className="mt-3 inline-flex items-center gap-2 text-[12px] font-bold text-[#FF8C38] hover:underline"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  contact@bidossessi.bj
                </a>
              </div>
            </div>
          </aside>

          {/* Contenu */}
          <div id="document" className="min-w-0">
            <div className="rounded-[30px] bg-white border border-slate-200/80 p-6 sm:p-9 lg:p-11 shadow-sm">
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-wider">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FF6B00]/10 px-2.5 py-1 text-[#EA580C]">
                  <FileText className="w-3 h-3" />
                  {kicker}
                </span>
                <span className="rounded-full bg-[#F4F6FA] px-2.5 py-1 text-slate-500">
                  Dernière mise à jour : {updated}
                </span>
              </div>

              <h1 className="font-display text-2xl sm:text-3xl lg:text-[40px] font-extrabold text-[#0B2447] mt-4 leading-tight tracking-tight">
                {title}
              </h1>
              <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed max-w-3xl">
                {subtitle}
              </p>

              <div className="mt-7 space-y-8 text-[14px] sm:text-[15px] leading-relaxed text-slate-700">
                {children}
              </div>

              <div className="mt-10 rounded-2xl bg-[#F4F6FA] border border-slate-200/80 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <Lock className="w-5 h-5 text-[#0F2C6B] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-display font-extrabold text-sm text-[#0B2447]">
                      Dernière vérification
                    </p>
                    <p className="text-[12px] text-slate-500 mt-0.5">
                      Ces conditions sont régulièrement révisées. La version en
                      vigueur est celle publiée à la date ci-dessus.
                    </p>
                  </div>
                </div>
                <Link
                  href="/"
                  className="inline-flex shrink-0 items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0F2C6B] hover:bg-[#FF6B00] text-white text-xs font-bold transition"
                >
                  Retour à la boutique
                  <ArrowLeft className="w-3.5 h-3.5 rotate-180" />
                </Link>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-8 text-center text-[11px] text-slate-400">
          © {new Date().getFullYear()} BIDOSSESSI — Quartier Hounsa, Porto-Novo,
          Bénin.
        </div>
      </main>
    </div>
  );
}