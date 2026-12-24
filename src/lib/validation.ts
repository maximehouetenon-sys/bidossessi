import { z } from "zod";
import { sanitizePlainText } from "./security";
export { BENIN_CITIES } from "./format";

const cleanString = (min: number, max: number, msg?: string) =>
  z
    .string()
    .transform((s) => sanitizePlainText(s))
    .pipe(z.string().min(min, msg).max(max));

export const registerSchema = z.object({
  fullName: cleanString(2, 100, "Nom complet requis (min. 2 caractères)"),
  email: z.string().trim().toLowerCase().email("Adresse e-mail invalide").max(150),
  phone: z
    .string()
    .trim()
    .regex(/^[+0-9\s-]{8,20}$/, "Numéro de téléphone béninois ou international invalide"),
  password: z
    .string()
    .min(8, "Mot de passe : 8 caractères minimum")
    .max(128)
    .regex(/[A-Za-z]/, "Le mot de passe doit contenir au moins une lettre")
    .regex(/[0-9]/, "Le mot de passe doit contenir au moins un chiffre"),
  city: cleanString(2, 60).default("Porto-Novo"),
  address: z
    .string()
    .transform((s) => sanitizePlainText(s))
    .pipe(z.string().max(240))
    .default(""),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Adresse e-mail invalide"),
  password: z.string().min(1, "Mot de passe requis").max(128),
});

export const passwordChangeSchema = z.object({
  currentPassword: z.string().min(1, "Mot de passe actuel requis").max(128),
  newPassword: z
    .string()
    .min(10, "Nouveau mot de passe : 10 caractères minimum")
    .max(128)
    .regex(/[A-Z]/, "Doit contenir au moins une majuscule")
    .regex(/[a-z]/, "Doit contenir au moins une minuscule")
    .regex(/[0-9]/, "Doit contenir au moins un chiffre"),
});

export const profileUpdateSchema = z.object({
  fullName: cleanString(2, 100, "Nom complet requis"),
  phone: z.string().trim().regex(/^[+0-9\s-]{8,20}$/, "Numéro invalide"),
  city: cleanString(2, 60),
  address: z
    .string()
    .transform((s) => sanitizePlainText(s))
    .pipe(z.string().max(240)),
});

export const categoryInputSchema = z.object({
  name: cleanString(2, 80, "Nom de catégorie requis"),
  description: z
    .string()
    .transform((s) => sanitizePlainText(s))
    .pipe(z.string().max(240))
    .default(""),
  gradient: z.enum(["sky", "peach", "mint", "lavender", "rose"]).default("sky"),
  imageUrl: z.string().trim().max(500).default(""),
});

export const productInputSchema = z
  .object({
    categoryId: z.number().int().positive().optional(),
    newCategoryName: cleanString(2, 80).optional(),
    newCategoryGradient: z
      .enum(["sky", "peach", "mint", "lavender", "rose"])
      .optional(),
    name: cleanString(2, 140, "Nom du produit requis"),
    sku: cleanString(2, 60).optional(),
    description: cleanString(5, 2500, "Description requise"),
    retailPrice: z.number().int().min(100, "Prix minimum 100 FCFA").max(100_000_000),
    wholesalePrice: z.number().int().min(100).max(100_000_000).optional(),
    wholesaleMinQty: z.number().int().min(2).max(10000).optional(),
    stock: z.number().int().min(0).max(1_000_000),
    imageUrl: z
      .string()
      .trim()
      .min(1, "Image produit requise")
      .max(500)
      .refine(
        (u) => u.startsWith("/images/") || u.startsWith("/api/uploads/"),
        "URL d'image locale sécurisée uniquement"
      ),
    gallery: z.array(z.string().trim().max(500)).max(8).default([]),
    variants: z
      .array(cleanString(1, 60))
      .max(20)
      .default([]),
    badge: z
      .string()
      .transform((s) => sanitizePlainText(s))
      .pipe(z.string().max(30))
      .default(""),
    isFeatured: z.boolean().default(false),
    isActive: z.boolean().default(true),
    originTag: cleanString(2, 80).default("Import Direct Chine"),
  })
  .refine((data) => Boolean(data.categoryId || data.newCategoryName), {
    message: "Veuillez sélectionner ou créer une catégorie",
    path: ["categoryId"],
  });

export const checkoutItemSchema = z.object({
  productId: z.number().int().positive(),
  quantity: z.number().int().min(1).max(10000),
  variant: z
    .string()
    .transform((s) => sanitizePlainText(s))
    .pipe(z.string().max(60))
    .default(""),
});

export const checkoutSchema = z
  .object({
    customerName: cleanString(2, 100, "Nom du destinataire requis"),
    customerPhone: z
      .string()
      .trim()
      .regex(/^[+0-9\s-]{8,20}$/, "Téléphone requis pour FedaPay / livraison"),
    fulfillmentType: z.enum(["PICKUP", "DELIVERY"]).default("PICKUP"),
    city: cleanString(2, 60).default("Porto-Novo"),
    address: z
      .string()
      .transform((s) => sanitizePlainText(s))
      .pipe(z.string().max(300))
      .default(""),
    deliveryNotes: z
      .string()
      .transform((s) => sanitizePlainText(s))
      .pipe(z.string().max(300))
      .default(""),
    paymentMethod: z.literal("FEDAPAY"),
    promoCode: z
      .string()
      .trim()
      .max(30)
      .transform((s) => s.toUpperCase().replace(/[^A-Z0-9_-]/g, ""))
      .default(""),
    items: z.array(checkoutItemSchema).min(1, "Votre panier est vide").max(50),
  })
  .refine(
    (data) => data.fulfillmentType === "PICKUP" || data.address.trim().length >= 4,
    {
      message: "Quartier / repère précis requis pour la livraison à domicile",
      path: ["address"],
    }
  );

export const campaignInputSchema = z.object({
  title: cleanString(2, 120, "Titre requis"),
  message: cleanString(4, 320, "Message requis"),
  badgeText: cleanString(1, 30).default("PROMO"),
  promoCode: z
    .string()
    .trim()
    .max(24)
    .transform((s) => s.toUpperCase().replace(/[^A-Z0-9_-]/g, ""))
    .default(""),
  discountPercent: z.number().int().min(0).max(70).default(0),
  placement: z.enum(["MARQUEE", "PROMO_STRIP"]).default("PROMO_STRIP"),
  isActive: z.boolean().default(true),
});

export const orderAdminUpdateSchema = z.object({
  orderStatus: z
    .enum(["PENDING", "CONFIRMED", "PREPARING", "SHIPPED", "DELIVERED", "CANCELLED"])
    .optional(),
  paymentStatus: z.enum(["PENDING", "PAID", "FAILED"]).optional(),
});

export const storeSettingsSchema = z.object({
  storeName: cleanString(2, 80),
  slogan: cleanString(3, 180),
  whatsappNumber: z.string().trim().min(8).max(25),
  addressCotonou: cleanString(4, 200),
  announcementText: cleanString(4, 220),
  storeLogo: z.string().trim().max(500).default(""),
  cotonouDeliveryFee: z.number().int().min(0).max(50000),
  otherCitiesDeliveryFee: z.number().int().min(0).max(100000),
  freeDeliveryThreshold: z.number().int().min(0).max(5_000_000),
});

export const newsletterSchema = z.object({
  email: z.string().trim().toLowerCase().email("E-mail invalide").max(150),
});
