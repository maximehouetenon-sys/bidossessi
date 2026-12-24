import Link from "next/link";
import type { Metadata } from "next";
import { LegalShell } from "@/components/LegalShell";

export const metadata: Metadata = {
  title: "Mentions légales — BIDOSSESSI",
  description: "Mentions légales BIDOSSESSI : éditeur, quartier Hounsa à Porto-Novo, contact et hébergement.",
};


const h2 = "font-display text-base sm:text-lg font-extrabold text-[#0B2447]";
const p = "mt-1.5 text-[14px] sm:text-[15px] leading-relaxed text-slate-700";
const list = "mt-2 list-disc space-y-1 pl-5 text-[14px] sm:text-[15px] leading-relaxed text-slate-700";

export default function MentionsLegalesPage() {
  return (
    <LegalShell
      kicker="Informations légales"
      title="Mentions légales"
      subtitle="Informations sur l'entreprise BIDOSSESSI, son site et les coordonnées pour toute demande légale ou commerciale."
      updated="24 décembre 2026"
    >
      <div id="mentions-legales" className="space-y-8">
        <h2 className={h2}>1. Éditeur du site</h2>
        <ul className={list}>
          <li><strong>Raison sociale</strong> : BIDOSSESSI</li>
          <li><strong>Forme et activité</strong> : commerce de détail / import et revente d&apos;articles (électroménager, maroquinerie, chaussures, beauté, high-tech et services).</li>
          <li><strong>Siège social</strong> : Quartier Hounsa, Porto-Novo, Bénin.</li>
          <li><strong>E-mail</strong> :{" "}
            <a href="mailto:contact@bidossessi.bj" className="text-[#0F2C6B] underline underline-offset-2">
              contact@bidossessi.bj
            </a>
          </li>
          <li><strong>Téléphone / WhatsApp</strong> :{" "}
            <a href="tel:+22901970000000" className="text-[#0F2C6B] underline underline-offset-2">
              +229 01 97 00 00 00
            </a>
          </li>
          <li><strong>SIRET / RCCM</strong> : renseigné par l&apos;administrateur du site à la demande ; les données d&apos;immatriculation sont affichées dans l&apos;espace commercial lorsque disponibles.</li>
        </ul>

        <h2 className={`${h2} mt-6`}>2. Hébergement</h2>
        <p className={p}>
          Le site est hébergé sur un serveur dédié, avec chiffrement TLS/HTTPS
          obligatoire. Le prestataire d&apos;hébergement intervient uniquement pour
          l&apos;infrastructure technique, sans accès commercial aux données des
          clients au-delà de ce qui est techniquement nécessaire à l&apos;exploitation.
        </p>
        <p className={p}>
          Pays d&apos;hébergement et adresse exacte : mentionnés dans le panneau
          d&apos;administration et dans l&apos;espace technique du site ; ils peuvent
          évoluer lors d&apos;une migration. Cette page sera mise à jour en conséquence.
        </p>

        <h2 className={`${h2} mt-6`}>3. Responsable de la publication</h2>
        <p className={p}>
          Le responsable de la publication est le représentant légal de BIDOSSESSI.
          Toute demande relative à la publication d&apos;informations sur le site
          peut être adressée à l&apos;adresse e-mail ci-dessus.
        </p>

        <h2 className={`${h2} mt-6`}>4. Propriété intellectuelle</h2>
        <p className={p}>
          Les textes, visuels, logo, structure et éléments graphiques du site sont
          protégés par les droits d&apos;auteur et, le cas échéant, par les marques
          déposées. Toute reproduction sans autorisation écrite est interdite.
          Les photographies de produits peuvent provenir de fournisseurs ou être
          produites par l&apos;entreprise ; les marques affichées appartiennent à
          leurs propriétaires respectifs.
        </p>

        <h2 className={`${h2} mt-6`}>5. Données personnelles</h2>
        <p className={p}>
          Le traitement de vos données est décrit dans la{" "}
          <Link href="/confidentialite" className="text-[#0F2C6B] underline underline-offset-2">
            politique de confidentialité
          </Link>
          . Les paiements sont traités par FedaPay ; le site ne conserve aucune
          donnée de carte bancaire.
        </p>

        <h2 className={`${h2} mt-6`}>6. Contenus et liens</h2>
        <p className={p}>
          Les prix et descriptions sont mis à jour au plus près, mais des erreurs
          peuvent survenir ; nous corrigeons les erreurs manifeste. Les liens vers
          des sites tiers (WhatsApp, FedaPay) ne sont pas sous notre contrôle et
          leur usage relève des conditions de ces services.
        </p>

        <h2 className={`${h2} mt-6`}>7. Contact et médiation</h2>
        <p className={p}>
          Pour toute question ou contestation :{" "}
          <a href="mailto:contact@bidossessi.bj" className="text-[#0F2C6B] underline underline-offset-2">
            contact@bidossessi.bj
          </a>
          . Si un litige persiste, vous pouvez solliciter une médiateur ou une
          autorité compétente en Bénin.
        </p>

        <div className="mt-7 rounded-2xl bg-[#F4F6FA] border border-slate-200/80 p-4 text-[13px] text-slate-600">
          <strong>BIDOSSESSI</strong> — Quartier Hounsa, Porto-Novo, Bénin.
          Payez en toute sécurité via FedaPay (MTN MoMo, Moov Money, Celtiis ou
          carte). Retrait gratuit à Hounsa ou livraison à domicile.
        </div>

        <p className="mt-6 text-[12px] text-slate-500">
          Voir aussi :{" "}
          <Link href="/cgv" className="text-[#0F2C6B] underline underline-offset-2">
            CGV
          </Link>{" "}
          ·{" "}
          <Link href="/confidentialite" className="text-[#0F2C6B] underline underline-offset-2">
            Confidentialité
          </Link>{" "}
          ·{" "}
          <Link href="/cookies" className="text-[#0F2C6B] underline underline-offset-2">
            Cookies
          </Link>
          .
        </p>
      </div>
    </LegalShell>
  );
}