import { NextRequest, NextResponse } from "next/server";
import { getCurrentClient } from "@/lib/auth";
import { ensureUserAffiliateCode, getAffiliateStats } from "@/lib/affiliate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentClient();
    if (!user) {
      return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
    }
    const id = Number(user.id);
    const code = ensureUserAffiliateCode(id, String(user.fullName));
    const stats = getAffiliateStats(id, String(user.fullName));
    const base =
      process.env.NEXT_PUBLIC_SITE_URL || new URL(req.url).origin;
    return NextResponse.json(
      {
        affiliateCode: code,
        affiliateUrl: `${base}/api/affiliate?code=${code}`,
        totalClicks: stats.totalClicks,
        totalSalesCount: stats.totalSalesCount,
        totalCommissionEarned: stats.totalCommissionEarned,
        pendingCommission: stats.pendingCommission,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    console.error("affiliate/me error:", err);
    return NextResponse.json({ error: "Erreur interne" }, { status: 500 });
  }
}