export const BENIN_CITIES = [
  "Porto-Novo",
  "Cotonou",
  "Abomey-Calavi",
  "Sèmè-Podji",
  "Parakou",
  "Bohicon",
  "Ouidah",
  "Abomey",
  "Natitingou",
  "Lokossa",
  "Kandi",
] as const;

export function formatFcfa(amount: number): string {
  return (
    new Intl.NumberFormat("fr-FR", {
      maximumFractionDigits: 0,
    }).format(Math.round(amount)) + " FCFA"
  );
}

export const ORDER_STATUS_LABELS: Record<string, string> = {
  PENDING: "En attente de paiement",
  CONFIRMED: "Payée & Confirmée",
  PREPARING: "En préparation",
  SHIPPED: "Prête / En livraison",
  DELIVERED: "Livrée / Retirée",
  CANCELLED: "Annulée",
};

export const PAYMENT_STATUS_LABELS: Record<string, string> = {
  PENDING: "En attente FedaPay",
  PAID: "Payée via FedaPay",
  FAILED: "Échouée",
};

export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  FEDAPAY: "FedaPay (MTN MoMo, Moov Money, Celtiis & Carte)",
};

export const FULFILLMENT_LABELS: Record<string, string> = {
  PICKUP: "Retrait en boutique (Hounsa, Porto-Novo)",
  DELIVERY: "Livraison à domicile (Livreur)",
};

export interface CategoryDTO {
  id: number;
  name: string;
  slug: string;
  description: string;
  gradient: "sky" | "peach" | "mint" | "lavender" | "rose";
  imageUrl: string;
  sortOrder: number;
  productCount?: number;
}

export interface ProductDTO {
  id: number;
  categoryId: number;
  categoryName: string;
  categorySlug: string;
  name: string;
  slug: string;
  sku: string;
  description: string;
  retailPrice: number;
  wholesalePrice: number;
  wholesaleMinQty: number;
  stock: number;
  imageUrl: string;
  gallery: string[];
  variants: string[];
  badge: string;
  isFeatured: boolean;
  isActive: boolean;
  originTag: string;
}

export interface CampaignDTO {
  id: number;
  title: string;
  message: string;
  badgeText: string;
  promoCode: string;
  discountPercent: number;
  placement: "MARQUEE" | "PROMO_STRIP";
  isActive: boolean;
  createdAt: string;
}

export interface StoreSettingsDTO {
  storeName: string;
  slogan: string;
  whatsappNumber: string;
  addressCotonou: string;
  announcementText: string;
  storeLogo?: string;
  cotonouDeliveryFee: number;
  otherCitiesDeliveryFee: number;
  freeDeliveryThreshold: number;
}
