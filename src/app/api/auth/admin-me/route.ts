import { NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/auth";
import { ensureSeeded } from "@/lib/seed";

export const runtime = "nodejs";

export async function GET() {
  ensureSeeded();
  const admin = await getCurrentAdmin();
  return NextResponse.json({ admin });
}
