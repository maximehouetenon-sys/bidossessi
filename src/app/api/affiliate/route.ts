import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { ensureSeeded, getStoreSettings } from "@/lib/seed";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Page de partage d'affiliation : lien cliquable propre, compteur de clics et
// cookie d'affiliation valable 30 jours. Les commandes réalisées avec ce cookie
// sont automatiquement attribuées à l'affiliation correspondante (5% de commission).
export async function GET(req: NextRequest) {
  try {
    ensureSeeded();
    const { searchParams } = new URL(req.url);
    const code = (searchParams.get("code") || "").trim().toUpperCase();
    if (!code) return NextResponse.redirect(new URL("/", req.url));

    const db = getDb();
    db.prepare("INSERT INTO affiliate_clicks (affiliate_code) VALUES (?)").run(code);

    const store = getStoreSettings();
    const domain = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
    const link = `${domain}/api/affiliate?code=${code}`;
    const waText = encodeURIComponent(
      `Découvrez BIDOSSESSI : ${link} — ${store.slogan}`
    );
    const waUrl = `https://wa.me/22901970000000?text=${waText}`;

    const html = `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Lien d'affiliation — BIDOSSESSI</title>
  <meta name="robots" content="noindex" />
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0; font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
      background: #F4F6FA; color: #0B2447; display: grid; place-items: center;
      min-height: 100vh; padding: 24px;
    }
    .card {
      max-width: 560px; width: 100%; background: #fff; border-radius: 28px;
      padding: 32px; border: 1px solid #e2e8f0; box-shadow: 0 12px 40px rgba(8,26,59,.12);
      text-align: center;
    }
    .badge {
      display: inline-flex; align-items: center; gap: 8px;
      background: #FF6B00; color: #fff; padding: 8px 16px;
      border-radius: 999px; font-size: 12px; font-weight: 800;
    }
    h1 { font-size: 22px; margin: 18px 0 8px; line-height: 1.25; }
    p { font-size: 14px; line-height: 1.6; color: #475569; margin: 0 0 18px; }
    .code {
      display: block; background: #0F2C6B; color: #fff; padding: 16px;
      border-radius: 16px; font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 20px; font-weight: 800; margin: 12px 0 18px;
    }
    .row { display: flex; flex-wrap: wrap; gap: 10px; justify-content: center; }
    .btn {
      display: inline-flex; align-items: center; gap: 8px; padding: 12px 18px;
      border-radius: 14px; font-size: 13px; font-weight: 800; text-decoration: none;
      transition: transform .15s ease, background .15s ease;
    }
    .btn-primary { background: #FF6B00; color: #fff; }
    .btn-primary:hover { background: #EA580C; transform: translateY(-1px); }
    .btn-ghost { background: #F4F6FA; color: #0F2C6B; }
    .btn-ghost:hover { background: #e2e8f0; transform: translateY(-1px); }
    .note { margin-top: 20px; font-size: 12px; color: #64748b; }
  </style>
</head>
<body>
  <div class="card">
    <div class="badge">Programme d'affiliation BIDOSSESSI</div>
    <h1>Votre lien d'affiliation est prêt</h1>
    <p>Partagez ce lien. Chaque commande réalisée via ce lien vous rapporte <strong style="color:#FF6B00">5% de commission</strong> sur le volume total des commandes confirmées et payées.</p>
    <span class="code">${code}</span>
    <div class="row">
      <a class="btn btn-primary" href="${link}" target="_blank" rel="noopener noreferrer">Ouvrir mon lien</a>
      <a class="btn btn-ghost" href="${waUrl}" target="_blank" rel="noopener noreferrer">Partager sur WhatsApp</a>
    </div>
    <p class="note">En passant une commande via ce lien, vous serez crédité automatiquement pour les commandes suivies. Commission calculée sur le total TTC de chaque commande livrée.</p>
  </div>
</body>
</html>`;

    const res = new NextResponse(html, {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "X-Robots-Tag": "noindex, nofollow",
      },
    });
    res.cookies.set("bds_affiliate", code, {
      maxAge: 60 * 60 * 24 * 30,
      path: "/",
      sameSite: "lax",
      httpOnly: true,
    });
    return res;
  } catch (err) {
    console.error("Affiliate page error:", err);
    return NextResponse.redirect(new URL("/", req.url));
  }
}