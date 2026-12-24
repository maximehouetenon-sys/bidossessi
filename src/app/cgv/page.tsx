import Link from "next/link";
import type { Metadata } from "next";
import { LegalShell } from "@/components/LegalShell";

export const metadata: Metadata = {
  title: "CGV — Conditions générales de vente — BIDOSSESSI",
  description: "Conditions générales de vente BIDOSSESSI : paiement FedaPay, retrait à Hounsa ou livraison à domicile, retours et responsabilité.",
};


const h2 = "font-display text-base sm:text-lg font-extrabold text-[#0B2447]";
const p = "mt-1.5 text-[14px] sm:text-[15px] leading-relaxed text-slate-700";
const list = "mt-2 list-disc space-y-1 pl-5 text-[14px] sm:text-[15px] leading-relaxed text-slate-700";

export default function CgvPage() {
  return (
    <LegalShell
      kicker="Conditions générales de vente"
      title="Conditions Générales de Vente (CGV)"
      subtitle="Ces conditions encadrent toute commande passée sur la boutique en ligne BIDOSSESSI. Elles s'appliquent en plus de la politique de confidentialité. En passant commande, vous les acceptez."
      updated="24 décembre 2026"
    >
      <div id="cgv" className="space-y-8">
        <h2 className={h2}>1. Objet et acceptation</h2>
        <p className={p}>
          Les présentes conditions générales de vente régissent l&apos;usage de la
          boutique en ligne <strong>BIDOSSESSI</strong>, située au{" "}
          <strong>Quartier Hounsa, Porto-Novo, Bénin</strong>, et les ventes de
          biens et services proposés par nos services (import direct Chine,
          électroménager, maroquinerie, chaussures, beauté, high-tech, etc.).
        </p>
        <p className={p}>
          Commande = toute précommission ou achat effectuée via le site. En
          passant une commande, vous déclarez avoir lu et accepté ces conditions.
          Elles peuvent être modifiées ; la version applicable est celle en
          vigueur à la date de votre commande.
        </p>

        <h2 className={`${h2} mt-6`}>2. Hébergement, éditeur et responsable</h2>
        <p className={p}>
          Le site est un service commercial de BIDOSSESSI. Le contact commercial
          se fait à <strong>Quartier Hounsa, Porto-Novo, Bénin</strong>, par e-mail{" "}
          <a href="mailto:contact@bidossessi.bj" className="text-[#0F2C6B] underline underline-offset-2">
            contact@bidossessi.bj
          </a>{" "}
          ou au{" "}
          <a href="tel:+22901970000000" className="text-[#0F2C6B] underline underline-offset-2">
            +229 01 97 00 00 00
          </a>
          .
        </p>

        <h2 className={`${h2} mt-6`}>3. Prix et disponibilité</h2>
        <ul className={list}>
          <li>Les prix sont affichés en francs CFA (FCFA), taxes et frais inclus sauf mention contraire.</li>
          <li>La disponibilité est vérifiée à la validation du panier ; un article peut disparaître entre le panier et la confirmation, et nous vous informerons dans ce cas.</li>
          <li>Les erreurs manifestement tarifaires (ex. prix double ou zéro FCFA) peuvent être corrigées par nous et sont signalées au client.</li>
          <li>Les frais de livraison sont calculés selon l&apos;adresse et le mode choisi ; le retrait en boutique est gratuit.</li>
        </ul>

        <h2 className={`${h2} mt-6`}>4. Commande, paiement et confirmation</h2>
        <ul className={list}>
          <li>Une commande est enregistrée avec un numéro de suivi dès sa création.</li>
          <li>Le paiement est exclusivement effectué via <strong>FedaPay</strong> : MTN MoMo, Moov Money, Celtiis ou carte bancaire. La saisie des informations se fait sur la page de paiement sécurisée ; le site ne stocke jamais vos données bancaires.</li>
          <li>Votre commande est confirmée dès que FedaPay confirme le paiement. Un code de commande et un statut sont affichés dans votre espace client.</li>
          <li>En cas d&apos;échec ou d&apos;annulation du paiement, aucun débit définitif n&apos;est validé et la commande reste en attente ou est annulée selon le cas.</li>
          <li>Les remboursements éventuels sont effectués par FedaPay vers le même moyen d&apos;origine, dans les délais prévus par le prestataire.</li>
        </ul>

        <h2 className={`${h2} mt-6`}>5. Retrait à Hounsa et livraison</h2>
        <ul className={list}>
          <li><strong>Retrait à domicile du service (boutique)</strong> : vous retirez votre commande au comptoir de Hounsa, Porto-Novo, avec votre code de commande. Aucun frais.</li>
          <li><strong>Livraison à domicile</strong> : un livreur se déplace chez vous ou au bureau, dans la zone couverte et pour un frais indiqué au moment de la commande. Le délai dépend de la zone et des arrivages.</li>
          <li>Cotonou et les autres villes : des frais spécifiques s&apos;appliquent selon la distance. Livraison internationale hors Bénin non disponible sauf accord écrit.</li>
          <li>Vous devez être présent ou désigné pour réceptionner le colis. En cas d&apos;absence prolongée, le livreur vous recontacte et la commande peut être retirée en boutique dans les délais indiqués par le service.</li>
        </ul>

        <h2 className={`${h2} mt-6`}>6. Délais et délivrance</h2>
        <p className={p}>
          Les délais indiqués (arrivage, préparation, expédition) sont des estimés
          et non des garanties de date, sauf engagement écrit contraire. Nous
          nous engageons à informer le client en cas de retard ou d&apos;anomalie.
        </p>

        <h2 className={`${h2} mt-6`}>7. Propriété, droit et conformité</h2>
        <p className={p}>
          Les articles sont vendus tels quels au moment de la livraison, sous réserve
          des conditions générales et des assurances disponibles. Le client
          déclare être l&apos;âge légal ou disposer d&apos;l&apos;autorisation de
          l&apos;acquéreur pour les achats réglementés.
        </p>

        <h2 className={`${h2} mt-6`}>8. Retours, échanges et garanties</h2>
        <ul className={list}>
          <li><strong>Défaut ou article non conforme</strong> : contactez le service sous 7 jours après réception, avec le code de commande et photos. Nous procédons à l&apos;échange, au remplacement ou au remboursement via FedaPay.</li>
          <li><strong>Rétractation volontaire</strong> : vous pouvez annuler avant expédition pour un remboursement intégral des sommes versées (frais déjà engagés éventuellement pris en compte).</li>
          <li><strong>Erreur de taille ou de choix</strong> : échange possible selon la disponibilité du modèle.</li>
          <li>La garantie légale de conformité s&apos;applique dans les conditions et délais prévus par la loi applicable.</li>
        </ul>

        <h2 className={`${h2} mt-6`}>9. Responsabilité</h2>
        <p className={p}>
          Nous agissons avec diligence dans la préparation et l&apos;envoi. Nous ne
          pouvons être tenus responsable des pertes indirectes ni des dommages
          résultant d&apos;un usage non conforme des produits, sauf en cas de faute
          lourde ou de fait illicite. La responsabilité de chaque partie est
          limitée aux sommes effectivement versées pour la commande concernée.
        </p>

        <h2 className={`${h2} mt-6`}>10. Résiliation du compte</h2>
        <p className={p}>
          Vous pouvez fermer votre compte depuis votre espace client ; certaines
          données conservées par obligation légale (facturation, litiges) restent
          accessibles au service. Nous pouvons suspendre un compte en cas d&apos;usage
          frauduleux ou de violation des conditions.
        </p>

        <h2 className={`${h2} mt-6`}>11. Droit applicable et litiges</h2>
        <p className={p}>
          Ces conditions sont régies par le droit béninois. En cas de litige, une
          recherche d&apos;accord amiable est recherchée en premier lieu ; à défaut,
          la juridiction compétente est celle prévue par la loi applicable.
        </p>

        <h2 className={`${h2} mt-6`}>12. Contact</h2>
        <p className={p}>
          Toute question sur une commande :{" "}
          <a href="mailto:contact@bidossessi.bj" className="text-[#0F2C6B] underline underline-offset-2">
            contact@bidossessi.bj
          </a>{" "}
          ou WhatsApp{" "}
          <a href="https://wa.me/22901970000000" className="text-[#0F2C6B] underline underline-offset-2">
            +229 01 97 00 00 00
          </a>
          . Mentionnez votre numéro de commande.
        </p>

        <div className="mt-7 rounded-2xl bg-[#F4F6FA] border border-slate-200/80 p-4 text-[13px] text-slate-600">
          <strong>Point clé :</strong> paiement 100 % FedaPay, retrait gratuit à
          Hounsa ou livraison à domicile selon ce que vous choisissez. Vous restez
          libre de ces deux options.
        </div>

        <p className="mt-6 text-[12px] text-slate-500">
          Voir aussi :{" "}
          <Link href="/confidentialite" className="text-[#0F2C6B] underline underline-offset-2">
            Politique de confidentialité
          </Link>{" "}
          ·{" "}
          <Link href="/mentions-legales" className="text-[#0F2C6B] underline underline-offset-2">
            Mentions légales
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