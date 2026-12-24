import { getDb } from "./db";
import { syncOrderToFirebase, syncUserToFirebase } from "./firebase-sync";

export function generateAffiliateCode(fullName: string, id: number): string {
  const clean = fullName
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9]/g, "")
    .toUpperCase()
    .slice(0, 6);
  return `BDS-${clean}-${id}`;
}

export function ensureUserAffiliateCode(userId: number, fullName: string): string {
  const db = getDb();
  const row = db.prepare("SELECT affiliate_code FROM users WHERE id = ?").get(userId) as { affiliate_code?: string } | undefined;
  if (row?.affiliate_code && row.affiliate_code.trim() !== "") {
    return row.affiliate_code;
  }
  const code = generateAffiliateCode(fullName, userId);
  db.prepare("UPDATE users SET affiliate_code = ? WHERE id = ?").run(code, userId);
  syncUserToFirebase(userId, { affiliateCode: code, fullName }).catch(() => {});
  return code;
}

export interface AffiliateStats {
  affiliateCode: string;
  totalClicks: number;
  totalSalesCount: number;
  totalCommissionEarned: number;
  pendingCommission: number;
}

export function getAffiliateStats(userId: number, fullName: string): AffiliateStats {
  const code = ensureUserAffiliateCode(userId, fullName);
  const db = getDb();
  
  const statsRow = db.prepare(
    `SELECT COUNT(*) as sales_count, COALESCE(SUM(total_fcfa), 0) as total_volume 
     FROM orders 
     WHERE affiliate_code = ? AND payment_status = 'PAID'`
  ).get(code) as { sales_count: number; total_volume: number };

  const clicksRow = db.prepare(
    `SELECT COALESCE(SUM(clicks), 0) as clicks FROM affiliate_clicks WHERE affiliate_code = ?`
  ).get(code) as { clicks: number } | undefined;

  const commissionRate = 0.05; // 5% de commission affiliation
  const earned = Math.round(statsRow.total_volume * commissionRate);

  return {
    affiliateCode: code,
    totalClicks: clicksRow?.clicks ?? 0,
    totalSalesCount: statsRow.sales_count,
    totalCommissionEarned: earned,
    pendingCommission: earned,
  };
}