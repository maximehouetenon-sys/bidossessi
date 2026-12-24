import { getDb } from "./db";
import { encryptSensitive, hashPassword } from "./security";
import type { CampaignDTO, StoreSettingsDTO } from "./format";

let seeded = false;

export function ensureSeeded(): void {
  if (seeded) return;
  const db = getDb();

  const defaultSettings: Record<string, string> = {
    storeName: "BIDOSSESSI",
    slogan:
      "Articles tendance importés directement de Chine — commandez depuis chez vous, retirez à Porto-Novo (Hounsa) sans file d'attente ou faites-vous livrer.",
    whatsappNumber: "+229 01 97 00 00 00",
    addressCotonou: "Quartier Hounsa, Porto-Novo • Bénin",
    announcementText:
      "BIDOSSESSI Porto-Novo (Hounsa) • Paiement 100% sécurisé via FedaPay • Retrait boutique 0 FCFA ou livraison à domicile",
    storeLogo: "",
    cotonouDeliveryFee: "1000",
    otherCitiesDeliveryFee: "2000",
    freeDeliveryThreshold: "75000",
  };

  const insertSetting = db.prepare(
    "INSERT OR IGNORE INTO store_settings (key, value) VALUES (?, ?)"
  );
  for (const [k, v] of Object.entries(defaultSettings)) {
    insertSetting.run(k, v);
  }

  const userCount = (
    db.prepare("SELECT COUNT(*) as cnt FROM users").get() as { cnt: number }
  ).cnt;

  if (userCount === 0) {
    const adminEmail =
      process.env.INITIAL_ADMIN_EMAIL?.trim().toLowerCase() || "admin@bidossessi.bj";
    const adminPass =
      process.env.INITIAL_ADMIN_PASSWORD?.trim() || "AdminBidossessi2026!";

    const insertUser = db.prepare(
      `INSERT INTO users (full_name, email, phone, password_hash, role, city, address, is_wholesaler)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    );
    insertUser.run(
      "Administrateur BIDOSSESSI",
      adminEmail,
      encryptSensitive("+2290197000000"),
      hashPassword(adminPass),
      "ADMIN",
      "Porto-Novo",
      encryptSensitive("Quartier Hounsa, Porto-Novo"),
      0
    );
    insertUser.run(
      "Koffi Mensah",
      "client@bidossessi.bj",
      encryptSensitive("+2290196123456"),
      hashPassword("ClientBidossessi2026!"),
      "CLIENT",
      "Porto-Novo",
      encryptSensitive("Quartier Hounsa, Porto-Novo"),
      0
    );
  }

  const catCount = (
    db.prepare("SELECT COUNT(*) as cnt FROM categories").get() as { cnt: number }
  ).cnt;

  if (catCount === 0) {
    const insertCat = db.prepare(
      `INSERT INTO categories (name, slug, description, gradient, image_url, sort_order)
       VALUES (?, ?, ?, ?, ?, ?)`
    );
    insertCat.run(
      "Électroménager",
      "electromenager",
      "Air fryers, blenders pro, bouilloires et appareils cuisine importés.",
      "sky",
      "/images/cat-electromenager.jpg",
      1
    );
    insertCat.run(
      "Sacs & Maroquinerie",
      "sacs-maroquinerie",
      "Sacs à main tendance, ensembles cabas, pochettes et sacs business.",
      "peach",
      "/images/cat-sacs.jpg",
      2
    );
    insertCat.run(
      "Chaussures & Sneakers",
      "chaussures-sneakers",
      "Baskets lifestyle, mocassins, sandales et modèles arrivage direct.",
      "lavender",
      "/images/cat-chaussures.jpg",
      3
    );
    insertCat.run(
      "Beauté & Soins",
      "beaute-soins",
      "Sérums visage, coffrets soin peau, accessoires beauté et parfums.",
      "mint",
      "/images/cat-beaute.jpg",
      4
    );
    insertCat.run(
      "High-Tech & Gadgets",
      "high-tech-gadgets",
      "Écouteurs sans fil ANC, montres connectées et accessoires malins.",
      "rose",
      "/images/prod-tech.jpg",
      5
    );
  }

  const prodCount = (
    db.prepare("SELECT COUNT(*) as cnt FROM products").get() as { cnt: number }
  ).cnt;

  if (prodCount === 0) {
    const getCatId = (slug: string): number =>
      (
        db.prepare("SELECT id FROM categories WHERE slug = ?").get(slug) as {
          id: number;
        }
      ).id;

    const elecId = getCatId("electromenager");
    const sacsId = getCatId("sacs-maroquinerie");
    const chaussId = getCatId("chaussures-sneakers");
    const beauteId = getCatId("beaute-soins");
    const techId = getCatId("high-tech-gadgets");

    const insertProd = db.prepare(
      `INSERT INTO products (
        category_id, name, slug, sku, description,
        retail_price, wholesale_price, wholesale_min_qty, stock,
        image_url, gallery_json, variants_json, badge, is_featured, is_active, origin_tag
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`
    );

    insertProd.run(
      elecId,
      "Duo Air Fryer Digital 6.5L & Blender Inox Pro",
      "duo-air-fryer-blender-pro",
      "BDS-EL-101",
      "Friteuse sans huile tactile 1800W couplée à un blender haute puissance lames titane. Prise 220V incluse, disponible à notre boutique de Hounsa.",
      48500,
      48500,
      5,
      42,
      "/images/cat-electromenager.jpg",
      JSON.stringify(["/images/cat-electromenager.jpg"]),
      JSON.stringify(["Noir Mat / Inox", "Argent Brossé"]),
      "Arrivage",
      1,
      "Import Direct Chine"
    );

    insertProd.run(
      elecId,
      "Blender Multifonction Haute Puissance Cuisine",
      "blender-multifonction-cuisine",
      "BDS-EL-102",
      "Mixeur puissant lames acier inoxydable pour jus frais, épices et smoothies. Bol incassable grande capacité, moteur silencieux.",
      22500,
      22500,
      5,
      36,
      "/images/cat-electromenager.jpg",
      JSON.stringify(["/images/cat-electromenager.jpg"]),
      JSON.stringify(["Noir / Acier", "Gris Anthracite"]),
      "Populaire",
      0,
      "Import Direct Chine"
    );

    insertProd.run(
      sacsId,
      "Ensemble Sac Cabas Cuir Vegan + Pochette Camel",
      "ensemble-sac-cabas-camel",
      "BDS-SC-201",
      "Duo élégant grand cabas structuré et mini sac bandoulière assorti. Finition grainée premium, coutures renforcées et bandoulière réglable.",
      24000,
      24000,
      5,
      60,
      "/images/cat-sacs.jpg",
      JSON.stringify(["/images/cat-sacs.jpg"]),
      JSON.stringify(["Camel / Crème", "Noir Classique", "Bordeaux"]),
      "Nouveau",
      1,
      "Import Direct Chine"
    );

    insertProd.run(
      sacsId,
      "Sac Bandoulière Chic Minimaliste Fermoir Doré",
      "sac-bandouliere-fermoir-dore",
      "BDS-SC-202",
      "Format compact idéal sorties et bureau, double compartiment intérieur zippé, chaîne et lanière confort.",
      14500,
      14500,
      5,
      74,
      "/images/cat-sacs.jpg",
      JSON.stringify(["/images/cat-sacs.jpg"]),
      JSON.stringify(["Beige Crème", "Noir", "Marron Chocolat"]),
      "Tendance",
      0,
      "Import Direct Chine"
    );

    insertProd.run(
      chaussId,
      "Sneakers Chunky Urban Indigo Edition",
      "sneakers-chunky-urban-indigo",
      "BDS-CH-301",
      "Baskets tendance semelle épaisse ultra-légère antidérapante, empeigne respirante et finitions soignées. Confort garanti toute la journée.",
      22000,
      22000,
      5,
      55,
      "/images/cat-chaussures.jpg",
      JSON.stringify(["/images/cat-chaussures.jpg"]),
      JSON.stringify(["39", "40", "41", "42", "43", "44"]),
      "Top Vente",
      1,
      "Import Direct Chine"
    );

    insertProd.run(
      chaussId,
      "Baskets Running AirFlex Légères",
      "baskets-running-airflex",
      "BDS-CH-302",
      "Chaussures de sport et marche quotidienne, maille aérée adaptée au climat tropical, semelle amortissante.",
      16500,
      16500,
      5,
      90,
      "/images/cat-chaussures.jpg",
      JSON.stringify(["/images/cat-chaussures.jpg"]),
      JSON.stringify(["38", "39", "40", "41", "42", "43"]),
      "Arrivage",
      0,
      "Import Direct Chine"
    );

    insertProd.run(
      beauteId,
      "Coffret Soin Éclat Glass Skin (Sérum + Crème + Nettoyant)",
      "coffret-soin-eclat-glass-skin",
      "BDS-BT-401",
      "Routine complète en 3 étapes : nettoyant doux moussant, sérum concentré éclat et crème hydratante barrière. Convient à tous types de peaux.",
      19500,
      19500,
      5,
      70,
      "/images/cat-beaute.jpg",
      JSON.stringify(["/images/cat-beaute.jpg"]),
      JSON.stringify(["Coffret 3 pièces", "Coffret + Masques"]),
      "Nouveau",
      1,
      "Import Direct Chine"
    );

    insertProd.run(
      techId,
      "Pack Audio Casque ANC Studio + Montre Connectée AMOLED",
      "pack-casque-anc-montre-amoled",
      "BDS-HT-501",
      "Casque Bluetooth 5.3 réduction active de bruit (40h d'autonomie) + Smartwatch appels Bluetooth, suivi sportif et notifications WhatsApp.",
      34000,
      34000,
      5,
      48,
      "/images/prod-tech.jpg",
      JSON.stringify(["/images/prod-tech.jpg"]),
      JSON.stringify(["Noir Mat", "Gris Titane"]),
      "Promo",
      1,
      "Import Direct Chine"
    );
  }

  const campCount = (
    db.prepare("SELECT COUNT(*) as cnt FROM campaigns").get() as { cnt: number }
  ).cnt;

  if (campCount === 0) {
    const insertCamp = db.prepare(
      `INSERT INTO campaigns (title, message, badge_text, promo_code, discount_percent, placement, is_active)
       VALUES (?, ?, ?, ?, ?, ?, 1)`
    );
    insertCamp.run(
      "Retrait Express sans attente à Hounsa",
      "Commandez depuis chez vous et récupérez votre colis préparé en priorité à Porto-Novo (Quartier Hounsa) — 0 FCFA de frais !",
      "CLICK & COLLECT",
      "HOUNSA5",
      5,
      "PROMO_STRIP"
    );
    insertCamp.run(
      "Nouvel arrivage conteneur Chine",
      "Paiement 100% sécurisé via FedaPay (MTN MoMo, Moov Money, Celtiis & Carte).",
      "ARRIVAGE",
      "",
      0,
      "MARQUEE"
    );
  }

  seeded = true;
}

export function getStoreSettings(): StoreSettingsDTO {
  ensureSeeded();
  const db = getDb();
  const rows = db.prepare("SELECT key, value FROM store_settings").all() as {
    key: string;
    value: string;
  }[];
  const map = new Map(rows.map((r) => [r.key, r.value]));
  return {
    storeName: map.get("storeName") ?? "BIDOSSESSI",
    slogan: map.get("slogan") ?? "",
    whatsappNumber: map.get("whatsappNumber") ?? "+229 01 97 00 00 00",
    addressCotonou: map.get("addressCotonou") ?? "Quartier Hounsa, Porto-Novo, Bénin",
    announcementText: map.get("announcementText") ?? "",
    storeLogo: map.get("storeLogo") ?? undefined,
    cotonouDeliveryFee: Number(map.get("cotonouDeliveryFee") ?? 1000),
    otherCitiesDeliveryFee: Number(map.get("otherCitiesDeliveryFee") ?? 2000),
    freeDeliveryThreshold: Number(map.get("freeDeliveryThreshold") ?? 75000),
  };
}

export function getActiveCampaigns(): CampaignDTO[] {
  ensureSeeded();
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT id, title, message, badge_text, promo_code, discount_percent, placement, is_active, created_at
       FROM campaigns WHERE is_active = 1 ORDER BY id DESC`
    )
    .all() as Array<Record<string, unknown>>;

  return rows.map((r) => ({
    id: Number(r.id),
    title: String(r.title),
    message: String(r.message),
    badgeText: String(r.badge_text),
    promoCode: String(r.promo_code),
    discountPercent: Number(r.discount_percent),
    placement: r.placement === "MARQUEE" ? "MARQUEE" : "PROMO_STRIP",
    isActive: Boolean(r.is_active),
    createdAt: String(r.created_at),
  }));
}
