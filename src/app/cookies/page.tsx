import Link from "next/link";
import type { Metadata } from "next";
import { LegalShell } from "@/components/LegalShell";

export const metadata: Metadata = {
  title: "Politique de cookies — BIDOSSESSI",
  description: "Politique de cookies BIDOSSESSI : cookies nécessaires, sécurité, gestion dans votre navigateur.",
};


const h2 = "font-display text-base sm:text-lg font-extrabold text-[#0B2447]";
const p = "mt-1.5 text-[14px] sm:text-[15px] leading-relaxed text-slate-700";
const list = "mt-2 list-disc space-y-1 pl-5 text-[14px] sm:text-[15px] leading-relaxed text-slate-700";

export default function CookiesPage() {
  return (
    <LegalShell
      kicker="Cookies et traceurs"
      title="Politique de cookies"
      subtitle="Ce qui est stocké dans votre navigateur, pourquoi, comment le gérer et ce que cela change pour votre expérience sur la boutique BIDOSSESSI."
      updated="24 décembre 2026"
    >
      <div id="cookies" className="space-y-8">
        <h2 className={h2}>1. Qu&apos;est-ce qu&apos;un cookie ?</h2>
        <p className={p}>
          Un cookie est un petit fichier texte déposé sur votre appareil lors de
          votre visite. Il permet au site de&apos;se souvenir de certaines
          informations (panier, session, préférences) et de fonctionner correctement.
          Des technologies similaires (stockage local, identifiants) peuvent être
          utilisées pour le même besoin.
        </p>

        <h2 className={`${h2} mt-6`}>2. Cookies strictement nécessaires</h2>
        <p className={p}>
          Ces cookies sont indispensables au fonctionnement du site et ne peuvent
          pas être refusés sans casser certaines fonctionnalités :
        </p>
        <ul className={list}>
          <li><strong>Session / authentification</strong> : maintenir votre connexion ou votre panier et sécuriser l&apos;accès à votre espace client.</li>
          <li><strong>Sécurité</strong> : token CSRF, détection d&apos;usurpation de session, protection contre les attaques.</li>
          <li><strong>Fonctionnement</strong> : mémoriser vos choix de tri ou de filtre pendant une session.</li>
        </ul>
        <p className={p}>
          Ils sont conservés le temps de la session ou quelques jours selon leur
          rôle, puis supprimés.
        </p>

        <h2 className={`${h2} mt-6`}>3. Cookies de mesure d&apos;audience</h2>
        <p className={p}>
          Si un outil de mesure d&apos;audience est activé, il est utilisé de façon
          agrégée pour compter les visites et comprendre les pages les plus consultées.
          Aucune donnée personnelle identifiable n&apos;est vendue. Vous pouvez le
          refuser via les réglages de votre navigateur ; cela ne change pas l&apos;accès
          à la boutique.
        </p>

        <h2 className={`${h2} mt-6`}>4. Cookies de marketing</h2>
        <p className={p}>
          Le site ne dépose pas de cookies publicitaires tiers par défaut. Si cette
          pratique devait être ajoutée, un bandeau de consentement serait affiché et
          les cookies publicitaires ne seraient déposés qu&apos;après votre accord.
        </p>

        <h2 className={`${h2} mt-6`}>5. Comment gérer les cookies ?</h2>
        <ul className={list}>
          <li>Via les paramètres de votre navigateur (cookies, vie privée, données de navigation).</li>
          <li>En supprimant régulièrement les cookies ou en navigant en mode privé.</li>
          <li>En désactivant les cookies non essentiels ; les cookies nécessaires restent nécessaires.</li>
        </ul>
        <p className={p}>
          Notez que la désactivation de certains cookies peut rendre certains
          services inutilisables (panier non mémorisé, connexion impossible).
        </p>

        <h2 className={`${h2} mt-6`}>6. Cookies de services tiers</h2>
        <p className={p}>
          Les pages de paiement FedaPay et les liens WhatsApp peuvent déposer leurs
          propres traceurs lors de votre navigation sur ces services externes.
          Les politiques de ces prestataires s&apos;appliquent à cet instant.
        </p>

        <h2 className={`${h2} mt-6`}>7. Durée de conservation</h2>
        <p className={p}>
          Les cookies sont conservés pour la durée nécessaire à leur finalité :
          session jusqu&apos;à la fermeture du navigateur, ou quelques jours pour
          certains réglages, jusqu&apos;à votre désinscription ou votre déconnexion.
        </p>

        <h2 className={`${h2} mt-6`}>8. Votre consentement</h2>
        <p className={p}>
          Pour les traceurs non essentiels, nous demandons votre accord avant de les
          déposer. Vous pouvez modifier votre choix à tout moment depuis la page
          de confidentialité ou via les réglages de votre navigateur.
        </p>

        <h2 className={`${h2} mt-6`}>9. Mise à jour</h2>
        <p className={p}>
          Cette politique peut évoluer si les technologies ou l&apos;activité du site
          changent. La date de dernière mise à jour figure en haut de la page.
        </p>

        <div className="mt-7 rounded-2xl bg-[#F4F6FA] border border-slate-200/80 p-4 text-[13px] text-slate-600">
          <strong>En pratique :</strong> votre panier et votre connexion continuent
          de fonctionner grâce aux cookies nécessaires ; les cookies publicitaires
          restent optionnels et non utilisés par défaut.
        </div>

        <p className="mt-6 text-[12px] text-slate-500">
          Voir aussi :{" "}
          <Link href="/confidentialite" className="text-[#0F2C6B] underline underline-offset-2">
            Politique de confidentialité
          </Link>{" "}
          ·{" "}
          <Link href="/cgv" className="text-[#0F2C6B] underline underline-offset-2">
            CGV
          </Link>{" "}
          ·{" "}
          <Link href="/mentions-legales" className="text-[#0F2C6B] underline underline-offset-2">
            Mentions légales
          </Link>
          .
        </p>
      </div>
    </LegalShell>
  );
}