import Link from "next/link";
import type { Metadata } from "next";
import { LegalShell } from "@/components/LegalShell";

export const metadata: Metadata = {
  title: "Politique de confidentialité — BIDOSSESSI",
  description: "Politique de confidentialité BIDOSSESSI (Porto-Novo, Hounsa) : données collectées, droits, conservation et sécurité. Site sécurisé en HTTPS.",
};


const h2 = "font-display text-base sm:text-lg font-extrabold text-[#0B2447]";
const p = "mt-1.5 text-[14px] sm:text-[15px] leading-relaxed text-slate-700";
const list = "mt-2 list-disc space-y-1 pl-5 text-[14px] sm:text-[15px] leading-relaxed text-slate-700";

export default function ConfidentialitePage() {
  return (
    <LegalShell
      kicker="Protection des données"
      title="Politique de confidentialité"
      subtitle="Cette politique explique quelles données collecte BIDOSSESSI, pourquoi, comment elles sont conservées et quels droits vous avez sur elles. Elle s'applique à la boutique en ligne et au service client."
      updated="24 décembre 2026"
    >
      <div id="confidentialite">
        <h2 className={h2}>1. Qui est responsable du traitement ?</h2>
        <p className={p}>
          Le responsable du traitement est <strong>BIDOSSESSI</strong>, dont le
          siège social se trouve au <strong>Quartier Hounsa, Porto-Novo, Bénin</strong>.
          Vous pouvez le contacter à l&apos;adresse{" "}
          <a href="mailto:contact@bidossessi.bj" className="text-[#0F2C6B] underline underline-offset-2">
            contact@bidossessi.bj
          </a>{" "}
          ou par téléphone / WhatsApp au{" "}
          <a href="tel:+22901970000000" className="text-[#0F2C6B] underline underline-offset-2">
            +229 01 97 00 00 00
          </a>
          .
        </p>

        <h2 className={`${h2} mt-6`}>2. Quelles données nous collectons ?</h2>
        <p className={p}>
          Nous collectons uniquement les données nécessaires au traitement de vos
          commandes et à la relation commerciale :
        </p>
        <ul className={list}>
          <li>
            <strong>Données de compte</strong> : nom, prénom, adresse e-mail,
            numéro de téléphone, ville, adresse de livraison ou de retrait.
          </li>
          <li>
            <strong>Données de commande</strong> : articles commandés, prix,
            quantité, mode de livraison, historique de vos commandes.
          </li>
          <li>
            <strong>Données de paiement</strong> : identifiant de transaction
            fourni par FedaPay, montant, date, statut de paiement. Nos serveurs
            ne stockent jamais le numéro de votre carte bancaire ni votre code
            MoMo.
          </li>
          <li>
            <strong>Données de navigation</strong> : les éléments nécessaires au
            fonctionnement du site (panier, session de connexion, protection
            contre les usurpations). Aucun profilage publicitaire n'est utilisé.
          </li>
        </ul>
        <p className={p}>
          Si vous nous contactez, nous conservons aussi le contenu de cet échange
          pour répondre à votre demande et assurer la traçabilité.
        </p>

        <h2 className={`${h2} mt-6`}>3. Pourquoi et sur quelle base les traitements sont-ils licites ?</h2>
        <ul className={list}>
          <li>
            <strong>Exécution du contrat</strong> : pour traiter votre commande,
            préparer la livraison ou le retrait et réaliser le paiement.
          </li>
          <li>
            <strong>Obligation légale</strong> : facturation, comptabilité et
            respect des obligations fiscales.
          </li>
          <li>
            <strong>Intérêt légitime</strong> : prévention de la fraude, gestion
            des demandes de sécurité et amélioration du service.
          </li>
          <li>
            <strong>Votre consentement</strong> : si vous acceptez de recevoir nos
            nouveautés par e-mail, vous pouvez vous désinscrire à tout moment.
          </li>
        </ul>

        <h2 className={`${h2} mt-6`}>4. Qui a accès à vos données ?</h2>
        <p className={p}>
          Vos données ne sont ni vendues ni louées. Elles sont accessibles uniquement
          au personnel authentifié de BIDOSSESSI habilité à les consulter pour
          traiter votre commande ou gérer votre compte. Nous utilisons des prestataires
          techniques indispensables (hébergement, paiement via FedaPay), contraints
          par contrat à protéger ces informations.
        </p>

        <h2 className={`${h2} mt-6`}>5. Comment protégeons-nous vos données ?</h2>
        <ul className={list}>
          <li>Chiffrement AES-256-GCM des numéros de téléphone et adresses stockés en base.</li>
          <li>Mots de passe hashés avec un algorithme à coût élevé (scrypt), jamais stockés en clair.</li>
          <li>Connexion HTTPS obligatoire, cookies d&apos;session sécurisés et anti-CSRF.</li>
          <li>Accès à l&apos;espace administratif restreint aux comptes autorisés.</li>
        </ul>

        <h2 className={`${h2} mt-6`}>6. Combien de temps conservons-nous les données ?</h2>
        <ul className={list}>
          <li>Données de compte : tant que votre compte est actif, puis pendant la durée nécessaire pour répondre à un litige ou respecter une obligation légale.</li>
          <li>Données comptables et fiscales : la durée exigée par la réglementation béninoise.</li>
          <li>Newsletter : jusqu'à votre désinscription.</li>
        </ul>

        <h2 className={`${h2} mt-6`}>7. Quels sont vos droits ?</h2>
        <p className={p}>Vous disposez notamment des droits suivants :</p>
        <ul className={list}>
          <li>Accès aux données vous concernant.</li>
          <li>Rectification des informations inexactes.</li>
          <li>Effacement de vos données lorsque la collecte n'est plus nécessaire.</li>
          <li>Limitation ou opposition à certains traitements.</li>
          <li>Retrait de votre consentement à tout moment (sans affecter les traitements antérieurement licites).</li>
        </ul>
        <p className={p}>
          Pour exercer ces droits, écrivez à{" "}
          <a href="mailto:contact@bidossessi.bj" className="text-[#0F2C6B] underline underline-offset-2">
            contact@bidossessi.bj
          </a>{" "}
          en indiquant les éléments permettant de vérifier votre identité (pour
          éviter une modification non autorisée de votre compte). Nous répondons
          dans un délai raisonnable et pouvons demander des justificatifs.
        </p>
        <p className={p}>
          Si vous n'êtes pas satisfait de la réponse, vous pouvez saisir la
          commission nationale compétente en matière de protection des données
          en Bénin.
        </p>

        <h2 className={`${h2} mt-6`}>8. Transferts et sécurité</h2>
        <p className={p}>
          Les données sont traitées sur des serveurs sécurisés. Si un prestataire
          technique agit hors du Bénin, les transferts sont encadrés par des
          garanties contractuelles équivalentes. Les sessions et formulaires sont
          protégés contre les attaques courantes, et les paiements sont gérés
          entièrement par FedaPay.
        </p>

        <h2 className={`${h2} mt-6`}>9. Cookies et traceurs</h2>
        <p className={p}>
          Nous utilisons uniquement les cookies strictement nécessaires au fonctionnement
          du site (session, sécurité) et, le cas échéant, les cookies de la newsletter.
          Vous pouvez les gérer dans les paramètres de votre navigateur ; refuser
          les cookies non essentiels ne vous empêche pas de commander.
        </p>

        <h2 className={`${h2} mt-6`}>10. Modification de la politique</h2>
        <p className={p}>
          Cette politique peut être mise à jour pour refléter l'évolution du service
          ou de la réglementation. La date de dernière mise à jour figure en haut
          de la page. Nous vous informons d'un changement substantiel par un message
          sur le site.
        </p>

        <div className="mt-7 rounded-2xl bg-[#F4F6FA] border border-slate-200/80 p-4 text-[13px] text-slate-600">
          <strong>En résumé :</strong> nous collectons le strict minimum, protégeons
          vos informations, ne les vendons jamais et tenons vos données sécurisées.
          Vous restez maître de vos informations.
        </div>

        <p className="mt-6 text-[12px] text-slate-500">
          Pour toute question :{" "}
          <Link href="/mentions-legales" className="text-[#0F2C6B] underline underline-offset-2">
            Mentions légales
          </Link>{" "}
          ·{" "}
          <Link href="/cgv" className="text-[#0F2C6B] underline underline-offset-2">
            Conditions de vente
          </Link>
          .
        </p>
      </div>
    </LegalShell>
  );
}